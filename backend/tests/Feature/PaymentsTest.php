<?php

use App\Models\AuditLog;
use App\Models\Payment;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(fn () => Storage::fake('local'));

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

function receipt(int $kb = 50): UploadedFile
{
    return UploadedFile::fake()->create('receipt.pdf', $kb, 'application/pdf');
}

it('lets only students with payments.upload_receipt pay online', function (string $role) {
    actingAsRole($role);

    $this->post('/api/payments', ['amount_cents' => 100000, 'method' => 'transfer', 'file' => receipt()])
        ->assertStatus($role === 'student' ? 201 : 403);
})->with('roles');

it('saves an online payment as pending with a private receipt', function () {
    $student = actingAsRole('student')->studentProfile;

    $response = $this->post('/api/payments', ['amount_cents' => 100000, 'method' => 'transfer', 'file' => receipt()])
        ->assertCreated()
        ->assertJsonPath('status', 'pending')
        ->assertJsonPath('source', 'online')
        ->assertJsonPath('has_receipt', true)
        ->assertJsonPath('student.id', $student->id)
        ->assertJsonPath('student.cin', $student->cin);

    $payment = Payment::find($response->json('id'));
    Storage::disk('local')->assertExists($payment->receipt_path);
    expect($payment->receipt_path)->toStartWith("receipts/{$student->id}/");
});

it('applies the 300 KB and file type rules to receipts', function () {
    actingAsRole('student');

    $this->post('/api/payments', ['amount_cents' => 1000, 'method' => 'transfer', 'file' => receipt(301)])
        ->assertStatus(422)->assertJsonValidationErrors('file');
    $this->post('/api/payments', ['amount_cents' => 1000, 'method' => 'transfer', 'file' => UploadedFile::fake()->create('r.gif', 10, 'image/gif')])
        ->assertStatus(422)->assertJsonValidationErrors('file');
    $this->post('/api/payments', ['amount_cents' => 1000, 'method' => 'transfer'])
        ->assertStatus(422)->assertJsonValidationErrors('file');
});

it('records in-person payments only with payments.record, saved valid with the verifier', function (string $role) {
    $user = actingAsRole($role);
    $student = makeStudent();

    $response = $this->postJson('/api/payments/in-person', ['student_id' => $student->id, 'amount_cents' => 150000, 'method' => 'cash']);

    if (in_array($role, ['admin', 'secretary'])) {
        $response->assertCreated()
            ->assertJsonPath('status', 'valid')
            ->assertJsonPath('source', 'in_person')
            ->assertJsonPath('has_receipt', false)
            ->assertJsonPath('verified_by.id', $user->id);
        expect($response->json('verified_at'))->not->toBeNull();
    } else {
        $response->assertForbidden();
    }
})->with('roles');

it('counts only valid payments in the balance', function () {
    actingAsRole('secretary');
    $student = makeStudent(); // licence B: 350000
    Payment::factory()->for($student)->valid()->create(['amount_cents' => 100000]);
    Payment::factory()->for($student)->create(['amount_cents' => 50000]);
    Payment::factory()->for($student)->rejected()->create(['amount_cents' => 70000]);

    $this->getJson("/api/students/{$student->id}")
        ->assertJsonPath('balance', ['price_cents' => 350000, 'paid_cents' => 100000, 'remaining_cents' => 250000]);
    $this->getJson('/api/students')->assertJsonPath('data.0.balance.paid_cents', 100000);
});

it('blocks a payment larger than the remaining balance', function () {
    $student = actingAsRole('student')->studentProfile;
    Payment::factory()->for($student)->valid()->create(['amount_cents' => 300000]);

    $this->withHeader('Accept-Language', 'en')
        ->post('/api/payments', ['amount_cents' => 50001, 'method' => 'transfer', 'file' => receipt()])
        ->assertStatus(422)
        ->assertJsonPath('errors.amount_cents.0', 'Remaining balance: 500.00 MAD');

    expect(Storage::disk('local')->allFiles())->toBeEmpty();

    $this->post('/api/payments', ['amount_cents' => 50000, 'method' => 'transfer', 'file' => receipt()])->assertCreated();
});

it('blocks an in-person overpayment too', function () {
    actingAsRole('secretary');
    $student = makeStudent();

    $this->withHeader('Accept-Language', 'fr')
        ->postJson('/api/payments/in-person', ['student_id' => $student->id, 'amount_cents' => 350001, 'method' => 'cash'])
        ->assertStatus(422)
        ->assertJsonPath('errors.amount_cents.0', 'Reste à payer : 3 500.00 MAD');
});

it('verifies payments only with payments.verify', function (string $role) {
    actingAsRole($role);
    $payment = Payment::factory()->create();

    $this->postJson("/api/payments/{$payment->id}/verify", ['status' => 'valid'])
        ->assertStatus(in_array($role, ['admin', 'secretary']) ? 200 : 403);
})->with('roles');

it('verifies a pending payment, saves the verifier and writes the audit log', function () {
    $secretary = actingAsRole('secretary');
    $payment = Payment::factory()->create(['amount_cents' => 80000]);

    $this->postJson("/api/payments/{$payment->id}/verify", ['status' => 'valid'])
        ->assertOk()
        ->assertJsonPath('status', 'valid')
        ->assertJsonPath('verified_by.id', $secretary->id);

    $log = AuditLog::where('action', 'payment.verified')->sole();
    expect($log->user_id)->toBe($secretary->id)
        ->and($log->subject_type)->toBe('payment')
        ->and($log->subject_id)->toBe($payment->id)
        ->and($log->old_values)->toBe(['status' => 'pending'])
        ->and($log->new_values['status'])->toBe('valid');
});

it('rejects with a reason and logs it', function () {
    actingAsRole('secretary');
    $payment = Payment::factory()->create();

    $this->postJson("/api/payments/{$payment->id}/verify", ['status' => 'rejected'])
        ->assertStatus(422)->assertJsonValidationErrors('reason');

    $this->postJson("/api/payments/{$payment->id}/verify", ['status' => 'rejected', 'reason' => 'Amount does not match'])
        ->assertOk()->assertJsonPath('rejection_reason', 'Amount does not match');

    expect(AuditLog::where('action', 'payment.rejected')->count())->toBe(1);
});

it('verifies only pending payments', function (string $state) {
    actingAsRole('secretary');
    $payment = Payment::factory()->{$state}()->create();

    $this->postJson("/api/payments/{$payment->id}/verify", ['status' => 'valid'])
        ->assertStatus(422)->assertJsonValidationErrors('status');
})->with(['valid', 'rejected']);

it('re-checks the balance when validating', function () {
    actingAsRole('secretary');
    $student = makeStudent();
    $first = Payment::factory()->for($student)->create(['amount_cents' => 300000]);
    $second = Payment::factory()->for($student)->create(['amount_cents' => 100000]);

    $this->postJson("/api/payments/{$first->id}/verify", ['status' => 'valid'])->assertOk();
    $this->postJson("/api/payments/{$second->id}/verify", ['status' => 'valid'])
        ->assertStatus(422)->assertJsonValidationErrors('amount_cents');

    expect($second->fresh()->status)->toBe('pending');
});

it('lists payments: staff see all, students their own, instructors nothing', function (string $role, int $status, ?int $count) {
    $user = actingAsRole($role);
    Payment::factory()->count(2)->create();
    if ($role === 'student') {
        Payment::factory()->for($user->studentProfile)->create();
    }

    $response = $this->getJson('/api/payments')->assertStatus($status);
    if ($count !== null) {
        $response->assertJsonCount($count, 'data');
    }
})->with([
    ['admin', 200, 2],
    ['secretary', 200, 2],
    ['instructor', 403, null],
    ['student', 200, 1],
]);

it('orders the pending queue oldest first', function () {
    actingAsRole('secretary');
    $new = Payment::factory()->create(['created_at' => now()]);
    $old = Payment::factory()->create(['created_at' => now()->subDay()]);

    $this->getJson('/api/payments?status=pending')->assertJsonPath('data.0.id', $old->id)->assertJsonPath('data.1.id', $new->id);
});

it('serves receipt files only through the policy', function (string $role, bool $own, int $status) {
    $user = actingAsRole($role);
    $student = $own ? $user->studentProfile : makeStudent();
    Storage::disk('local')->put('receipts/test/receipt.pdf', '%PDF-1.4');
    $payment = Payment::factory()->for($student)->withReceipt()->create();

    $this->get("/api/payments/{$payment->id}/receipt")->assertStatus($status);
})->with([
    ['admin', false, 200],
    ['secretary', false, 200],
    ['instructor', false, 403],
    ['student', true, 200],
    ['student', false, 403],
]);

it('generates a printable PDF receipt for valid payments only', function () {
    $user = actingAsRole('student');
    $valid = Payment::factory()->for($user->studentProfile)->valid()->create();
    $pending = Payment::factory()->for($user->studentProfile)->create();

    $response = $this->get("/api/payments/{$valid->id}/printable")->assertOk()->assertHeader('Content-Type', 'application/pdf');
    expect($response->getContent())->toStartWith('%PDF');

    $this->getJson("/api/payments/{$pending->id}/printable")->assertStatus(422);
    $this->getJson('/api/payments/'.Payment::factory()->valid()->create()->id.'/printable')->assertForbidden();
});
