<?php

use App\Models\Student;
use App\Models\User;

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

it('lists students by role: staff see all, others only their own', function (string $role, int $visible) {
    $user = actingAsRole($role);
    makeStudent();
    makeStudent();
    if ($role === 'instructor') {
        makeStudent(['instructor_id' => $user->id]);
    }

    $response = $this->getJson('/api/students')->assertOk();
    // the student role has his own file, staff created none
    expect($response->json('meta.total'))->toBe($visible);
})->with([
    ['admin', 2],
    ['secretary', 2],
    ['instructor', 1],
    ['student', 1],
]);

it('creates student accounts only with students.create', function (string $role) {
    actingAsRole($role);
    $licence = licence();

    $response = $this->postJson('/api/students', [
        'name' => 'Yasmine Alaoui', 'email' => 'yasmine@example.test', 'cin' => 'ab123456',
        'phone' => '0600000001', 'licence_type_id' => $licence->id,
    ]);

    if (in_array($role, ['admin', 'secretary'])) {
        $response->assertCreated()
            ->assertJsonPath('student.cin', 'AB123456')
            ->assertJsonPath('student.licence_type.code', 'B')
            ->assertJsonPath('student.file_complete', false)
            ->assertJsonPath('student.balance.remaining_cents', 350000)
            ->assertJsonStructure(['student' => ['id', 'user_id', 'name', 'email', 'cin', 'phone', 'licence_type', 'status', 'instructor', 'file_complete', 'balance', 'hours', 'created_at'], 'temporary_password']);

        $user = User::where('email', 'yasmine@example.test')->first();
        expect($user->hasRole('student'))->toBeTrue()->and($user->must_change_password)->toBeTrue();
    } else {
        $response->assertForbidden();
    }
})->with('roles');

it('shows a student file only to allowed users', function (string $role, bool $own, int $status) {
    $user = actingAsRole($role);
    $student = match (true) {
        $own && $role === 'student' => $user->studentProfile,
        $own && $role === 'instructor' => makeStudent(['instructor_id' => $user->id]),
        default => makeStudent(),
    };

    $this->getJson("/api/students/{$student->id}")->assertStatus($status);
})->with([
    ['admin', false, 200],
    ['secretary', false, 200],
    ['instructor', true, 200],
    ['instructor', false, 403],
    ['student', true, 200],
    ['student', false, 403],
]);

it('updates student files only with students.create', function (string $role) {
    actingAsRole($role);
    $student = makeStudent();

    $this->patchJson("/api/students/{$student->id}", ['phone' => '0611111111', 'status' => 'completed'])
        ->assertStatus(in_array($role, ['admin', 'secretary']) ? 200 : 403);
})->with('roles');

it('returns the signed-in student file on /me/student', function () {
    $user = actingAsRole('student');

    $this->getJson('/api/me/student')->assertOk()->assertJsonPath('user_id', $user->id);
});

it('returns 404 on /me/student for staff', function () {
    actingAsRole('secretary');

    $this->getJson('/api/me/student')->assertNotFound()->assertJsonPath('message', 'This account has no student file.');
});

it('searches students by name, cin and email', function () {
    actingAsRole('secretary');
    makeStudent(['cin' => 'XY998877']);
    Student::factory()->for(User::factory()->state(['name' => 'Omar Tazi']))->create();

    $this->getJson('/api/students?q=XY99')->assertJsonCount(1, 'data');
    $this->getJson('/api/students?q=omar')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Omar Tazi');
});

it('validates cin uniqueness and instructor role', function () {
    actingAsRole('secretary');
    makeStudent(['cin' => 'AB123456']);
    $notInstructor = userWithRole('secretary');

    $this->postJson('/api/students', [
        'name' => 'X', 'email' => 'x@example.test', 'cin' => 'AB123456',
        'licence_type_id' => 999, 'instructor_id' => $notInstructor->id,
    ])->assertStatus(422)->assertJsonValidationErrors(['cin', 'licence_type_id', 'instructor_id']);
});
