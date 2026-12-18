<?php

use App\Models\Lesson;
use App\Models\Vehicle;

dataset('roles', ['admin', 'secretary', 'instructor', 'student']);

it('lists vehicles for staff only', function (string $role) {
    actingAsRole($role);
    Vehicle::factory()->create();

    $this->getJson('/api/vehicles')->assertStatus($role === 'student' ? 403 : 200);
})->with('roles');

it('manages vehicles only with vehicles.manage', function (string $role) {
    actingAsRole($role);
    licence('B');
    $vehicle = Vehicle::factory()->create();
    $allowed = $role === 'admin';

    $this->postJson('/api/vehicles', ['name' => 'Dacia Logan B', 'plate' => '11111-a-1', 'licence_type_code' => 'B'])
        ->assertStatus($allowed ? 201 : 403);
    $this->patchJson("/api/vehicles/{$vehicle->id}", ['status' => 'maintenance'])->assertStatus($allowed ? 200 : 403);
    $this->deleteJson("/api/vehicles/{$vehicle->id}")->assertStatus($allowed ? 204 : 403);
})->with('roles');

it('returns the vehicle resource shape', function () {
    actingAsRole('admin');
    licence('A');

    $this->postJson('/api/vehicles', ['name' => 'Moto école', 'plate' => '22222-b-2', 'licence_type_code' => 'A'])
        ->assertCreated()
        ->assertJson(['name' => 'Moto école', 'plate' => '22222-B-2', 'licence_type_code' => 'A', 'status' => 'active']);
});

it('refuses to delete a vehicle with upcoming lessons', function () {
    actingAsRole('admin');
    $vehicle = Vehicle::factory()->create();
    Lesson::factory()->create(['vehicle_id' => $vehicle->id, 'status' => 'approved']);

    $this->deleteJson("/api/vehicles/{$vehicle->id}")->assertStatus(422);
});

it('lists instructors for staff only', function (string $role) {
    actingAsRole($role);
    userWithRole('instructor', ['name' => 'Hamid Moniteur']);

    $response = $this->getJson('/api/instructors')->assertStatus($role === 'student' ? 403 : 200);
    if ($role !== 'student') {
        $response->assertJsonFragment(['name' => 'Hamid Moniteur']);
    }
})->with('roles');
