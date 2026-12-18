<?php

namespace App\Actions\Users;

use App\Models\User;
use Illuminate\Support\Str;

class CreateUserAction
{
    /**
     * Creates an account with a random temporary password that must be changed at first login.
     *
     * @return array{0: User, 1: string} the user and the temporary password
     */
    public function execute(array $data, string $role): array
    {
        $temporaryPassword = Str::password(12, symbols: false);

        $user = User::create([
            'name' => $data['name'],
            'email' => Str::lower($data['email']),
            'locale' => $data['locale'] ?? config('app.locale'),
            'password' => $temporaryPassword,
            'must_change_password' => true,
        ]);

        $user->assignRole($role);

        return [$user, $temporaryPassword];
    }
}
