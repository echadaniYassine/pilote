<?php

namespace App\Services;

use App\Support\Permissions;
use Spatie\Permission\Models\Role;

class PermissionMatrix
{
    public function toArray(): array
    {
        $roles = Role::query()->with('permissions')->get()->keyBy('name');

        return [
            'roles' => Permissions::ROLES,
            'permissions' => collect(Permissions::ALL)->map(fn ($group, $name) => ['name' => $name, 'group' => $group])->values()->all(),
            'matrix' => collect(Permissions::ROLES)->mapWithKeys(fn ($role) => [
                $role => $roles->get($role)?->permissions->pluck('name')->sort()->values()->all() ?? [],
            ])->all(),
            'locked' => Permissions::LOCKED,
        ];
    }
}
