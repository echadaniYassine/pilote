<?php

use App\Models\AuditLog;
use App\Models\User;

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

it('allows only users.manage to list users', function (string $role) {
    actingAsRole($role);

    $this->getJson('/api/users')->assertStatus($role === 'admin' ? 200 : 403);
})->with('roles');

it('allows only users.manage to create staff accounts', function (string $role) {
    actingAsRole($role);

    $response = $this->postJson('/api/users', ['name' => 'New Staff', 'email' => 'new@example.test', 'role' => 'instructor']);

    if ($role === 'admin') {
        $response->assertCreated()
            ->assertJsonPath('user.role', 'instructor')
            ->assertJsonPath('user.must_change_password', true)
            ->assertJsonStructure(['user', 'temporary_password']);
    } else {
        $response->assertForbidden();
    }
})->with('roles');

it('allows only users.manage to update and delete users', function (string $role) {
    actingAsRole($role);
    $target = userWithRole('instructor');

    $this->patchJson("/api/users/{$target->id}", ['name' => 'Renamed'])->assertStatus($role === 'admin' ? 200 : 403);
    $this->deleteJson("/api/users/{$target->id}")->assertStatus($role === 'admin' ? 204 : 403);
})->with('roles');

it('paginates and filters users', function () {
    actingAsRole('admin');
    userWithRole('instructor', ['name' => 'Karim Instructor']);
    userWithRole('secretary', ['name' => 'Nadia Secretary']);

    $this->getJson('/api/users?role=instructor')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.name', 'Karim Instructor')
        ->assertJsonStructure(['data', 'links', 'meta' => ['current_page', 'last_page', 'per_page', 'total']]);

    $this->getJson('/api/users?q=nadia')->assertJsonCount(1, 'data');
});

it('logs a role change in the audit log', function () {
    $admin = actingAsRole('admin');
    $target = userWithRole('instructor');

    $this->patchJson("/api/users/{$target->id}", ['role' => 'secretary'])->assertOk()->assertJsonPath('role', 'secretary');

    $log = AuditLog::where('action', 'user.role_changed')->first();
    expect($log)->not->toBeNull()
        ->and($log->user_id)->toBe($admin->id)
        ->and($log->subject_id)->toBe($target->id)
        ->and($log->old_values)->toBe(['role' => 'instructor'])
        ->and($log->new_values)->toBe(['role' => 'secretary']);
});

it('prevents the admin from deleting or demoting himself', function () {
    $admin = actingAsRole('admin');

    $this->deleteJson("/api/users/{$admin->id}")->assertStatus(422)->assertJsonPath('message', 'You cannot delete your own account.');
    $this->patchJson("/api/users/{$admin->id}", ['role' => 'secretary'])->assertStatus(422)->assertJsonValidationErrors('role');

    expect($admin->fresh()->hasRole('admin'))->toBeTrue();
});

it('validates new staff accounts', function () {
    actingAsRole('admin');
    User::factory()->create(['email' => 'taken@example.test']);

    $this->postJson('/api/users', ['name' => '', 'email' => 'taken@example.test', 'role' => 'student'])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['name', 'email', 'role']);
});
