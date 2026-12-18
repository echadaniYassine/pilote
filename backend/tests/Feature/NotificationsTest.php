<?php

use App\Models\Document;
use App\Models\Exam;
use App\Models\Lesson;
use App\Models\Payment;
use App\Models\User;
use App\Models\Vehicle;
use App\Notifications\BalanceReminder;
use App\Notifications\DocumentRejected;
use App\Notifications\DocumentsMissing;
use App\Notifications\ExamReminder;
use App\Notifications\LessonApproved;
use App\Notifications\LessonRefused;
use App\Notifications\PaymentRejected;
use App\Notifications\PaymentVerified;
use App\Notifications\ResetPasswordNotification;
use App\Services\SettingsService;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

it('notifies the student when a payment is verified or rejected', function () {
    Notification::fake();
    actingAsRole('secretary');
    $valid = Payment::factory()->create();
    $rejected = Payment::factory()->create();

    $this->postJson("/api/payments/{$valid->id}/verify", ['status' => 'valid'])->assertOk();
    $this->postJson("/api/payments/{$rejected->id}/verify", ['status' => 'rejected', 'reason' => 'Wrong amount'])->assertOk();

    Notification::assertSentTo($valid->student->user, PaymentVerified::class, fn ($n, $channels) => $channels === ['database', 'mail']);
    Notification::assertSentTo($rejected->student->user, PaymentRejected::class);
});

it('notifies the student when a lesson is approved or refused', function () {
    Notification::fake();
    actingAsRole('secretary');
    $instructor = userWithRole('instructor');
    $vehicle = Vehicle::factory()->create();
    $toApprove = Lesson::factory()->create();
    $toRefuse = Lesson::factory()->create(['starts_at' => now()->addDays(3), 'ends_at' => now()->addDays(3)->addHour()]);

    $this->postJson("/api/lessons/{$toApprove->id}/approve", ['instructor_id' => $instructor->id, 'vehicle_id' => $vehicle->id])->assertOk();
    $this->postJson("/api/lessons/{$toRefuse->id}/refuse", ['reason' => 'Holiday'])->assertOk();

    Notification::assertSentTo($toApprove->student->user, LessonApproved::class);
    Notification::assertSentTo($toRefuse->student->user, LessonRefused::class);
});

it('notifies the student when a document is rejected', function () {
    Notification::fake();
    actingAsRole('secretary');
    $document = Document::factory()->create();

    $this->postJson("/api/documents/{$document->id}/verify", ['status' => 'rejected', 'reason' => 'Expired'])->assertOk();

    Notification::assertSentTo($document->student->user, DocumentRejected::class);
});

it('sends only the in-app notification when email is disabled in settings', function () {
    Notification::fake();
    app(SettingsService::class)->set('channels', ['email' => false, 'sms' => false, 'whatsapp' => false]);
    actingAsRole('secretary');
    $payment = Payment::factory()->create();

    $this->postJson("/api/payments/{$payment->id}/verify", ['status' => 'valid'])->assertOk();

    Notification::assertSentTo($payment->student->user, PaymentVerified::class, fn ($n, $channels) => $channels === ['database']);
});

it('sends exam reminders three days before the exam', function () {
    Notification::fake();
    $soon = Exam::factory()->create(['date' => now()->addDays(3)->toDateString()]);
    $later = Exam::factory()->create(['date' => now()->addDays(5)->toDateString()]);

    $this->artisan('reminders:exams')->expectsOutput('Reminders sent: 1')->assertSuccessful();

    Notification::assertSentTo($soon->student->user, ExamReminder::class);
    Notification::assertNotSentTo($later->student->user, ExamReminder::class);
});

it('sends unpaid balance reminders to active students only', function () {
    Notification::fake();
    $owes = makeStudent();
    $paid = makeStudent();
    Payment::factory()->for($paid)->valid()->create(['amount_cents' => 350000]);
    $archived = makeStudent(['status' => 'archived']);

    $this->artisan('reminders:balances')->assertSuccessful();

    Notification::assertSentTo($owes->user, BalanceReminder::class, fn ($n) => $n->remainingCents === 350000);
    Notification::assertNotSentTo($paid->user, BalanceReminder::class);
    Notification::assertNotSentTo($archived->user, BalanceReminder::class);
});

it('reminds students of missing documents', function () {
    Notification::fake();
    $student = makeStudent();
    Document::factory()->for($student)->valid()->create(['type' => 'id_card']);

    $this->artisan('reminders:documents')->assertSuccessful();

    Notification::assertSentTo($student->user, DocumentsMissing::class, fn ($n) => $n->types === ['medical_certificate', 'photos']);
});

it('schedules the reminder commands', function () {
    $this->artisan('schedule:list')
        ->expectsOutputToContain('reminders:exams')
        ->expectsOutputToContain('reminders:balances')
        ->expectsOutputToContain('reminders:documents');
});

it('lists the user notifications in his language with the unread count', function () {
    $user = actingAsRole('student');
    $user->notify(new BalanceReminder(150000));
    $user->notify(new BalanceReminder(100000));
    $user->notifications()->first()->markAsRead();
    userWithRole('student')->notify(new BalanceReminder(5));

    $this->withHeader('Accept-Language', 'fr')->getJson('/api/notifications')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('meta.unread_count', 1)
        ->assertJsonPath('meta.total', 2)
        ->assertJsonPath('data.0.type', 'balance_reminder')
        ->assertJsonPath('data.0.data.title', 'Reste à payer')
        ->assertJsonPath('data.0.data.link', '/payments')
        ->assertJsonStructure(['data' => [['id', 'type', 'data' => ['title', 'body', 'link'], 'read_at', 'created_at']]]);

    $this->withHeader('Accept-Language', 'ar')->getJson('/api/notifications')
        ->assertJsonFragment(['body' => 'المبلغ المتبقي عليك هو 1 500.00 درهم.']);
});

it('marks notifications as read, only his own', function () {
    $user = actingAsRole('student');
    $user->notify(new BalanceReminder(1000));
    $user->notify(new BalanceReminder(2000));
    $other = userWithRole('student');
    $other->notify(new BalanceReminder(5));

    $id = $user->notifications()->first()->id;
    $this->postJson("/api/notifications/{$id}/read")->assertOk()->assertJsonPath('id', $id);
    $this->postJson('/api/notifications/'.$other->notifications()->first()->id.'/read')->assertNotFound();

    $this->postJson('/api/notifications/read-all')->assertOk();
    expect($user->unreadNotifications()->count())->toBe(0)
        ->and($other->unreadNotifications()->count())->toBe(1);
});

it('requires authentication for notifications', function () {
    $this->getJson('/api/notifications')->assertUnauthorized();
});

it('sends a reset link that points to the SPA', function () {
    Notification::fake();
    $user = userWithRole('student', ['email' => 'salma@example.test']);

    $this->postJson('/api/forgot-password', ['email' => 'salma@example.test'])->assertOk()->assertJsonStructure(['message']);

    Notification::assertSentTo($user, ResetPasswordNotification::class, function ($notification) use ($user) {
        $url = $notification->resetUrl($user);

        return str_starts_with($url, config('app.frontend_url').'/reset-password?token=')
            && str_contains($url, 'email=salma%40example.test');
    });
});

it('answers the same for unknown emails', function () {
    Notification::fake();

    $this->postJson('/api/forgot-password', ['email' => 'nobody@example.test'])
        ->assertOk()->assertJsonPath('message', 'If an account exists for this address, a reset link has been sent.');

    Notification::assertNothingSent();
});

it('resets the password with a valid token', function () {
    $user = userWithRole('student', ['email' => 'salma@example.test', 'must_change_password' => true]);
    $token = Password::broker()->createToken($user);

    $this->postJson('/api/reset-password', [
        'token' => $token, 'email' => 'salma@example.test',
        'password' => 'brand-new-pass', 'password_confirmation' => 'brand-new-pass',
    ])->assertOk();

    $user->refresh();
    expect(Hash::check('brand-new-pass', $user->password))->toBeTrue()
        ->and($user->must_change_password)->toBeFalse();
});

it('refuses an invalid reset token', function () {
    userWithRole('student', ['email' => 'salma@example.test']);

    $this->postJson('/api/reset-password', [
        'token' => 'invalid', 'email' => 'salma@example.test',
        'password' => 'brand-new-pass', 'password_confirmation' => 'brand-new-pass',
    ])->assertStatus(422)->assertJsonValidationErrors('email');
});

it('rate limits password reset requests', function () {
    Notification::fake();

    foreach (range(1, 3) as $i) {
        $this->postJson('/api/forgot-password', ['email' => 'someone@example.test'])->assertOk();
    }

    $this->postJson('/api/forgot-password', ['email' => 'someone@example.test'])->assertStatus(429);
});

it('renders the notification email in the user language', function () {
    $user = User::factory()->create(['locale' => 'fr', 'name' => 'Salma']);
    app()->setLocale('fr');
    $mail = (new BalanceReminder(150000))->toMail($user);
    expect($mail->subject)->toBe('Reste à payer')
        ->and($mail->introLines[0])->toBe('Il vous reste 1 500.00 MAD à payer.');
});

it('really sends the email through the mailer', function () {
    $user = userWithRole('student', ['locale' => 'ar']);

    $user->notify(new BalanceReminder(1000));

    $sent = app('mailer')->getSymfonyTransport()->messages();
    expect($sent)->toHaveCount(1)
        ->and($sent->first()->getOriginalMessage()->getSubject())->toBe('المبلغ المتبقي')
        ->and($user->notifications()->count())->toBe(1);
});
