<?php

namespace App\Policies;

use App\Models\User;
use Illuminate\Auth\Access\Response;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->can('users.manage');
    }

    /** Instructor list for selects: any staff member. */
    public function viewInstructors(User $user): bool
    {
        return $user->isStaff();
    }

    public function create(User $user): bool
    {
        return $user->can('users.manage');
    }

    public function update(User $user, User $target): bool
    {
        return $user->can('users.manage');
    }

    public function delete(User $user, User $target): Response
    {
        if (! $user->can('users.manage')) {
            return Response::deny();
        }

        return $user->is($target)
            ? Response::denyWithStatus(422, __('messages.users.cannot_delete_self'))
            : Response::allow();
    }
}
