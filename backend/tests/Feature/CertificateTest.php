<?php

use App\Actions\Certificates\CheckCertificateEligibilityAction;
use App\Models\AuditLog;
use App\Models\Document;
use App\Models\Lesson;
use App\Models\Student;
use App\Services\SettingsService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;

/** A student who finished every required hour (B: 20 + 20) with a complete file. */
function eligibleStudent(?Student $student = null): Student
{
    $student ??= makeStudent();
    Lesson::factory()->for($student)->completed('theory', 20 * 60)->create();
    Lesson::factory()->for($student)->completed('practice', 20 * 60)->create();
    foreach (['id_card', 'medical_certificate', 'photos'] as $type) {
        Document::factory()->for($student)->valid()->create(['type' => $type]);
    }

    return $student;
}

it('checks certificate access by role', function (string $role, bool $own, int $status) {
    $user = actingAsRole($role);
    $student = $own ? $user->studentProfile : makeStudent();

    $this->getJson("/api/students/{$student->id}/certificate")->assertStatus($status);
})->with([
    ['admin', false, 200],
    ['secretary', false, 200],
    ['instructor', false, 403],
    ['student', true, 200],
    ['student', false, 403],
]);

it('lists what is missing before the certificate', function () {
    actingAsRole('secretary');
    $student = makeStudent();
    Lesson::factory()->for($student)->completed('theory', 20 * 60)->create();
    Lesson::factory()->for($student)->completed('practice', 19 * 60)->create();

    $this->getJson("/api/students/{$student->id}/certificate")
        ->assertOk()
        ->assertJsonPath('eligible', false)
        ->assertJsonPath('missing', ['practice_hours', 'file_incomplete'])
        ->assertJsonPath('data.student_name', $student->user->name)
        ->assertJsonPath('data.licence_code', 'B');

    $this->get("/api/students/{$student->id}/certificate/pdf")->assertStatus(422);
    expect(AuditLog::count())->toBe(0);
});

it('generates the French PDF when eligible and writes the audit log', function () {
    $secretary = actingAsRole('secretary');
    $student = eligibleStudent();

    $this->getJson("/api/students/{$student->id}/certificate")->assertJsonPath('eligible', true)->assertJsonPath('missing', []);

    $response = $this->get("/api/students/{$student->id}/certificate/pdf")
        ->assertOk()
        ->assertHeader('Content-Type', 'application/pdf');
    expect($response->getContent())->toStartWith('%PDF');

    $log = AuditLog::where('action', 'certificate.generated')->sole();
    expect($log->user_id)->toBe($secretary->id)->and($log->subject_id)->toBe($student->id)->and($log->subject_type)->toBe('student');
});

it('renders the template with the demo line, settings and images', function () {
    Storage::fake('local');
    actingAsRole('admin');
    app(SettingsService::class)->set('school', ['name' => 'Auto-école Atlas (démo)', 'city' => 'Fès', 'address' => '', 'phone' => '']);
    $this->post('/api/settings/certificate/logo', ['file' => UploadedFile::fake()->image('logo.png', 120, 60)])->assertOk();

    $student = eligibleStudent();
    $html = view('certificates.attestation', [
        'data' => app(CheckCertificateEligibilityAction::class)->execute($student)['data'],
        'logo' => 'data:image/png;base64,xx',
        'signature' => null,
    ])->render();

    expect($html)->toContain('Attestation de fin de formation')
        ->toContain('Document de démonstration, non officiel')
        ->toContain('Auto-école Atlas (démo)')
        ->toContain('Fait à Fès');

    $this->get("/api/students/{$student->id}/certificate/pdf")->assertOk();
});

it('lets a student download his own certificate when eligible', function () {
    $user = actingAsRole('student');
    eligibleStudent($user->studentProfile);

    $this->get("/api/students/{$user->studentProfile->id}/certificate/pdf")->assertOk();
});

it('refuses the certificate when the role lost certificates.generate', function () {
    $user = actingAsRole('student');
    eligibleStudent($user->studentProfile);
    Role::findByName('student', 'web')->revokePermissionTo('certificates.generate');

    $this->get("/api/students/{$user->studentProfile->id}/certificate/pdf")->assertForbidden();
});
