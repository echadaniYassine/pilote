<?php

use App\Models\LicenceType;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

it('lets every signed-in user read settings and licence types', function (string $role) {
    actingAsRole($role);
    licence("A");

    $this->getJson('/api/settings')->assertOk()
        ->assertJsonPath('channels', ['email' => true, 'sms' => false, 'whatsapp' => false])
        ->assertJsonStructure([
            'school' => ['name', 'city', 'address', 'phone'],
            'required_documents' => [['type', 'label']],
            'certificate' => ['school_name', 'wording', 'stamp_text', 'has_logo', 'has_signature'],
            'channels', 'planning' => ['opening_hours', 'days', 'lesson_minutes'],
        ]);

    $this->getJson('/api/licence-types')->assertOk()
        ->assertJsonStructure([['id', 'code', 'name', 'theory_hours', 'practice_hours', 'price_cents']]);
})->with('roles');

it('lets only settings.edit change settings and licence types', function (string $role) {
    actingAsRole($role);
    $licence = licence();
    $allowed = $role === 'admin';

    $this->putJson('/api/settings', ['school' => ['name' => 'Auto-école Test']])->assertStatus($allowed ? 200 : 403);
    $this->putJson("/api/licence-types/{$licence->id}", ['price_cents' => 400000])->assertStatus($allowed ? 200 : 403);
})->with('roles');

it('updates settings partially and keeps sms and whatsapp disabled', function () {
    actingAsRole('admin');

    $this->putJson('/api/settings', [
        'school' => ['city' => 'Rabat'],
        'required_documents' => [['type' => 'id_card'], ['type' => 'driving_photo', 'label' => 'Photo']],
        'channels' => ['sms' => true],
    ])->assertOk()
        ->assertJsonPath('school.city', 'Rabat')
        ->assertJsonPath('school.name', 'Auto-école (démo)')
        ->assertJsonPath('required_documents.1', ['type' => 'driving_photo', 'label' => 'Photo'])
        ->assertJsonPath('channels.sms', false);
});

it('translates default document labels', function () {
    actingAsRole('student');

    $this->withHeader('Accept-Language', 'fr')->getJson('/api/settings')
        ->assertJsonPath('required_documents.1.label', 'Certificat médical');
});

it('uploads the certificate logo and signature privately', function () {
    Storage::fake('local');
    actingAsRole('admin');

    $this->post('/api/settings/certificate/logo', ['file' => UploadedFile::fake()->image('logo.png')])
        ->assertOk()->assertJsonPath('certificate.has_logo', true);
    $this->post('/api/settings/certificate/signature', ['file' => UploadedFile::fake()->create('sig.pdf', 10, 'application/pdf')])
        ->assertStatus(422);

    expect(Storage::disk('local')->allFiles('settings'))->toHaveCount(1);
});

it('refuses certificate image uploads without settings.edit', function () {
    actingAsRole('secretary');

    $this->post('/api/settings/certificate/logo', ['file' => UploadedFile::fake()->image('logo.png')])->assertForbidden();
});
