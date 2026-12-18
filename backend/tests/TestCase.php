<?php

namespace Tests;

use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /** Roles and permissions are needed by almost every test. */
    protected bool $seed = true;

    protected string $seeder = RolesAndPermissionsSeeder::class;

    protected function setUp(): void
    {
        parent::setUp();

        // Behave like the SPA: same-origin request so Sanctum starts the session.
        $this->withHeaders([
            'Accept' => 'application/json',
            'Referer' => 'http://localhost',
        ]);
    }
}
