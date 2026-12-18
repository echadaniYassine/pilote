<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

/** Create a user with the given role. Students also get a student file. */
function userWithRole(string $role, array $attributes = []): User
{
    if ($role === 'student') {
        $user = User::factory()->create($attributes);
        \App\Models\Student::factory()->for($user)->create();

        return $user->assignRole('student');
    }

    return User::factory()->create($attributes)->assignRole($role);
}

function actingAsRole(string $role): User
{
    $user = userWithRole($role);
    test()->actingAs($user);

    return $user;
}

/** A student file for a fresh student user. */
function makeStudent(array $attributes = []): \App\Models\Student
{
    return \App\Models\Student::factory()->create($attributes);
}

/** The licence type with this code, created with demo values if missing. */
function licence(string $code = 'B'): \App\Models\LicenceType
{
    return \App\Models\LicenceType::query()->where('code', $code)->first()
        ?? \App\Models\LicenceType::factory()->{strtolower($code)}()->create();
}
