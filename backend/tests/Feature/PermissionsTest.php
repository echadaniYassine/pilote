<?php

use App\Models\AuditLog;
use App\Models\Payment;
use App\Support\Permissions;
use Spatie\Permission\Models\Role;

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

it('shows the permission matrix only with permissions.manage', function (string $role) {
    actingAsRole($role);

    $this->getJson('/api/permissions')->assertStatus($role === 'admin' ? 200 : 403);
})->with('roles');

it('returns roles, permissions with groups, the matrix and the locked list', function () {
    actingAsRole('admin');

    $this->getJson('/api/permissions')
        ->assertOk()
        ->assertJsonPath('roles', ['admin', 'secretary', 'instructor', 'student'])
        ->assertJsonCount(count(Permissions::ALL), 'permissions')
        ->assertJsonPath('permissions.0', ['name' => 'users.manage', 'group' => 'users'])
        ->assertJsonPath('matrix.instructor', ['schedule.view_own', 'students.view_own'])
        ->assertJsonPath('locked', ['admin' => ['permissions.manage', 'users.manage', 'settings.edit', 'audit.view']]);
});

it('updates role permissions only with permissions.manage', function (string $role) {
    actingAsRole($role);

    $this->putJson('/api/roles/instructor/permissions', ['permissions' => ['students.view_own', 'schedule.view_own', 'exams.record']])
        ->assertStatus($role === 'admin' ? 200 : 403);
})->with('roles');

it('applies new permissions immediately and logs old and new values', function () {
    $admin = actingAsRole('admin');
    $instructor = userWithRole('instructor');

    $this->putJson('/api/roles/instructor/permissions', ['permissions' => ['students.view_own', 'schedule.view_own', 'exams.record']])
        ->assertOk()
        ->assertJsonPath('matrix.instructor', ['exams.record', 'schedule.view_own', 'students.view_own']);

    $log = AuditLog::where('action', 'role.permissions_changed')->sole();
    expect($log->user_id)->toBe($admin->id)
        ->and($log->old_values['permissions'])->toBe(['schedule.view_own', 'students.view_own'])
        ->and($log->new_values['added'])->toBe(['exams.record'])
        ->and($log->new_values['removed'])->toBe([]);

    // the instructor can now record exams
    $this->actingAs($instructor->fresh());
    $this->postJson('/api/exams', ['student_id' => makeStudent()->id, 'type' => 'theory', 'date' => '2027-01-11'])->assertCreated();
});

it('can remove a permission from a role', function () {
    actingAsRole('admin');
    $secretary = userWithRole('secretary');

    $permissions = array_values(array_diff(Permissions::defaults()['secretary'], ['payments.verify']));
    $this->putJson('/api/roles/secretary/permissions', ['permissions' => $permissions])->assertOk();

    $this->actingAs($secretary->fresh());
    $payment = Payment::factory()->create();
    $this->postJson("/api/payments/{$payment->id}/verify", ['status' => 'valid'])->assertForbidden();
});

it('never removes the locked admin permissions', function () {
    actingAsRole('admin');

    $this->putJson('/api/roles/admin/permissions', ['permissions' => ['users.manage', 'settings.edit', 'audit.view']])
        ->assertStatus(422)
        ->assertJsonPath('errors.permissions.0', 'The permission permissions.manage cannot be removed from the admin role.');

    expect(Role::findByName('admin', 'web')->hasPermissionTo('permissions.manage'))->toBeTrue()
        ->and(AuditLog::count())->toBe(0);
});

it('lets the admin change other admin permissions while keeping the locked ones', function () {
    actingAsRole('admin');

    $this->putJson('/api/roles/admin/permissions', ['permissions' => [...Permissions::lockedFor('admin'), 'dashboard.view']])
        ->assertOk()
        ->assertJsonPath('matrix.admin', ['audit.view', 'dashboard.view', 'permissions.manage', 'settings.edit', 'users.manage']);
});

it('validates permission names and roles', function () {
    actingAsRole('admin');

    $this->putJson('/api/roles/student/permissions', ['permissions' => ['make.coffee']])->assertStatus(422)->assertJsonValidationErrors('permissions.0');
    $this->putJson('/api/roles/pilot/permissions', ['permissions' => []])->assertNotFound();
});

it('shows the audit log only with audit.view', function (string $role) {
    actingAsRole($role);

    $this->getJson('/api/audit-logs')->assertStatus($role === 'admin' ? 200 : 403);
})->with('roles');

it('lists and filters audit log entries', function () {
    $admin = actingAsRole('admin');
    $target = userWithRole('instructor');
    $this->patchJson("/api/users/{$target->id}", ['role' => 'secretary'])->assertOk();
    $this->putJson('/api/roles/instructor/permissions', ['permissions' => ['students.view_own']])->assertOk();

    $this->getJson('/api/audit-logs')
        ->assertOk()
        ->assertJsonPath('meta.total', 2)
        ->assertJsonStructure(['data' => [['id', 'user' => ['id', 'name'], 'action', 'subject_type', 'subject_id', 'old_values', 'new_values', 'created_at']]]);

    $this->getJson('/api/audit-logs?action=user.role_changed')
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.user.id', $admin->id)
        ->assertJsonPath('data.0.new_values', ['role' => 'secretary']);
});
