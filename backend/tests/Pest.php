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
    return User::factory()->create($attributes)->assignRole($role);
}

function actingAsRole(string $role): User
{
    $user = userWithRole($role);
    test()->actingAs($user);

    return $user;
}
