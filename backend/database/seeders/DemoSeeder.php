<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Invented demo school "Auto-école Atlas (démo)". Demo data only:
 * every person, CIN and phone number here is made up. All demo passwords are "password".
 */
class DemoSeeder extends Seeder
{
    public function run(): void
    {
        $this->staff('Admin Atlas', 'admin@demo.pilote', 'admin');
        $this->staff('Nadia Secrétaire', 'secretary@demo.pilote', 'secretary');
    }

    private function staff(string $name, string $email, string $role): User
    {
        $user = User::updateOrCreate(['email' => $email], [
            'name' => $name,
            'password' => 'password',
            'locale' => 'fr',
            'must_change_password' => false,
        ]);
        $user->syncRoles([$role]);

        return $user;
    }
}
