<?php

namespace App\Actions\Permissions;

use App\Services\AuditLogger;
use App\Support\Permissions;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class UpdateRolePermissionsAction
{
    public function __construct(private AuditLogger $audit) {}

    /** Replaces the permissions of a role. Locked admin permissions can never be removed. */
    public function execute(Role $role, array $permissions): Role
    {
        $permissions = array_values(array_unique($permissions));
        sort($permissions);

        $removedLocked = array_diff(Permissions::lockedFor($role->name), $permissions);
        if ($removedLocked) {
            throw ValidationException::withMessages([
                'permissions' => array_map(
                    fn ($permission) => __('messages.permissions.locked', ['permission' => $permission]),
                    array_values($removedLocked),
                ),
            ]);
        }

        return DB::transaction(function () use ($role, $permissions) {
            $old = $role->permissions()->pluck('name')->sort()->values()->all();

            $role->syncPermissions($permissions);
            app(PermissionRegistrar::class)->forgetCachedPermissions();

            if ($old !== $permissions) {
                $this->audit->log('role.permissions_changed', ['role', $role->id], [
                    'role' => $role->name, 'permissions' => $old,
                ], [
                    'role' => $role->name,
                    'permissions' => $permissions,
                    'added' => array_values(array_diff($permissions, $old)),
                    'removed' => array_values(array_diff($old, $permissions)),
                ]);
            }

            return $role;
        });
    }
}
