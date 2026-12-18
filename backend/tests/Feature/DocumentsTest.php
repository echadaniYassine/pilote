<?php

use App\Models\Document;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(fn () => Storage::fake('local'));

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

it('uploads documents by role', function (string $role, bool $own, int $status) {
    $user = actingAsRole($role);
    $student = $own ? $user->studentProfile : makeStudent();

    $this->postJson("/api/students/{$student->id}/documents", [
        'type' => 'medical_certificate',
        'file' => UploadedFile::fake()->create('medical.pdf', 120, 'application/pdf'),
    ])->assertStatus($status);
})->with([
    ['admin', false, 201],
    ['secretary', false, 201],
    ['instructor', false, 403],
    ['student', true, 201],
    ['student', false, 403],
]);

it('stores documents privately with a random name and pending status', function () {
    $user = actingAsRole('student');
    $student = $user->studentProfile;

    $response = $this->postJson("/api/students/{$student->id}/documents", [
        'type' => 'id_card',
        'file' => UploadedFile::fake()->image('my-cin.png'),
    ])->assertCreated()
        ->assertJsonPath('status', 'pending')
        ->assertJsonPath('original_name', 'my-cin.png')
        ->assertJsonMissingPath('path');

    $document = Document::find($response->json('id'));
    expect($document->path)->toStartWith("documents/{$student->id}/")->not->toContain('my-cin');
    Storage::disk('local')->assertExists($document->path);
    expect($response->json('download_url'))->toBe("/api/documents/{$document->id}/download");
});

it('accepts 300 KB and refuses 301 KB', function () {
    $student = actingAsRole('student')->studentProfile;

    $this->postJson("/api/students/{$student->id}/documents", [
        'type' => 'photos', 'file' => UploadedFile::fake()->create('ok.pdf', 300, 'application/pdf'),
    ])->assertCreated();

    $this->postJson("/api/students/{$student->id}/documents", [
        'type' => 'photos', 'file' => UploadedFile::fake()->create('big.pdf', 301, 'application/pdf'),
    ])->assertStatus(422)->assertJsonValidationErrors('file');
});

it('refuses other file types', function (string $name, string $mime) {
    $student = actingAsRole('student')->studentProfile;

    $this->postJson("/api/students/{$student->id}/documents", [
        'type' => 'photos', 'file' => UploadedFile::fake()->create($name, 10, $mime),
    ])->assertStatus(422)->assertJsonValidationErrors('file');
})->with([
    ['photo.gif', 'image/gif'],
    ['notes.txt', 'text/plain'],
    ['script.php', 'application/x-php'],
    ['doc.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
]);

it('checks the real content type, not only the extension', function () {
    $student = actingAsRole('student')->studentProfile;
    $path = tempnam(sys_get_temp_dir(), 'upl');
    file_put_contents($path, '<?php echo "not a pdf";');

    $this->postJson("/api/students/{$student->id}/documents", [
        'type' => 'photos', 'file' => new UploadedFile($path, 'fake.pdf', 'application/pdf', null, true),
    ])->assertStatus(422)->assertJsonValidationErrors('file');
});

it('refuses document types that are not required', function () {
    $student = actingAsRole('student')->studentProfile;

    $this->postJson("/api/students/{$student->id}/documents", [
        'type' => 'passport', 'file' => UploadedFile::fake()->create('p.pdf', 10, 'application/pdf'),
    ])->assertStatus(422)->assertJsonValidationErrors('type');
});

it('downloads only through the policy', function (string $role, bool $own, int $status) {
    $user = actingAsRole($role);
    $student = match (true) {
        $own && $role === 'student' => $user->studentProfile,
        $own && $role === 'instructor' => makeStudent(['instructor_id' => $user->id]),
        default => makeStudent(),
    };
    Storage::disk('local')->put('documents/x/file.pdf', '%PDF-1.4 test');
    $document = Document::factory()->for($student)->create(['path' => 'documents/x/file.pdf']);

    $this->get("/api/documents/{$document->id}/download")->assertStatus($status);
})->with([
    ['admin', false, 200],
    ['secretary', false, 200],
    ['instructor', true, 200],
    ['instructor', false, 403],
    ['student', true, 200],
    ['student', false, 403],
]);

it('verifies documents only with documents.verify', function (string $role) {
    actingAsRole($role);
    $document = Document::factory()->create();

    $this->postJson("/api/documents/{$document->id}/verify", ['status' => 'valid'])
        ->assertStatus(in_array($role, ['admin', 'secretary']) ? 200 : 403);
})->with('roles');

it('requires a reason to reject and only verifies pending documents', function () {
    $secretary = actingAsRole('secretary');
    $document = Document::factory()->create();

    $this->postJson("/api/documents/{$document->id}/verify", ['status' => 'rejected'])
        ->assertStatus(422)->assertJsonValidationErrors('reason');

    $this->postJson("/api/documents/{$document->id}/verify", ['status' => 'rejected', 'reason' => 'Blurry photo'])
        ->assertOk()
        ->assertJsonPath('status', 'rejected')
        ->assertJsonPath('rejection_reason', 'Blurry photo')
        ->assertJsonPath('verified_by.id', $secretary->id);

    $this->postJson("/api/documents/{$document->id}/verify", ['status' => 'valid'])->assertStatus(422);
});

it('marks the file complete only when every required document is valid', function () {
    actingAsRole('secretary');
    $student = makeStudent();
    Document::factory()->for($student)->valid()->create(['type' => 'id_card']);
    Document::factory()->for($student)->valid()->create(['type' => 'medical_certificate']);
    Document::factory()->for($student)->create(['type' => 'photos']);

    $this->getJson("/api/students/{$student->id}")->assertJsonPath('file_complete', false);
    $this->getJson("/api/students/{$student->id}/documents")
        ->assertOk()
        ->assertJsonCount(3, 'data')
        ->assertJsonPath('required.2', ['type' => 'photos', 'label' => 'ID photos', 'status' => 'pending']);

    Document::factory()->for($student)->valid()->create(['type' => 'photos']);
    $this->getJson("/api/students/{$student->id}")->assertJsonPath('file_complete', true);
});

it('lists documents only for people who can see the file', function (string $role, int $status) {
    actingAsRole($role);
    $student = makeStudent();

    $this->getJson("/api/students/{$student->id}/documents")->assertStatus($status);
})->with([['admin', 200], ['secretary', 200], ['instructor', 403], ['student', 403]]);
