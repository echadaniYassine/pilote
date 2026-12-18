<?php

namespace App\Actions\Auth;

use App\Models\User;

class ChangePasswordAction
{
    public function execute(User $user, string $password): User
    {
        $user->forceFill([
            'password' => $password,
            'must_change_password' => false,
        ])->save();

        return $user;
    }
}
