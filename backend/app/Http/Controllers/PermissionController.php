<?php

namespace App\Http\Controllers;

use App\Actions\Permissions\UpdateRolePermissionsAction;
use App\Http\Requests\Permissions\UpdateRolePermissionsRequest;
use App\Http\Resources\PermissionMatrixResource;
use App\Services\PermissionMatrix;
use Illuminate\Support\Facades\Gate;
use Spatie\Permission\Models\Role;

class PermissionController extends Controller
{
    public function index(PermissionMatrix $matrix): PermissionMatrixResource
    {
        Gate::authorize('manage-permissions');

        return new PermissionMatrixResource($matrix->toArray());
    }

    public function update(UpdateRolePermissionsRequest $request, string $role, UpdateRolePermissionsAction $action, PermissionMatrix $matrix): PermissionMatrixResource
    {
        $model = Role::query()->where('name', $role)->where('guard_name', 'web')->firstOrFail();
        $action->execute($model, $request->validated('permissions'));

        return new PermissionMatrixResource($matrix->toArray());
    }
}
