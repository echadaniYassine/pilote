<?php

namespace Database\Factories;

use App\Models\LicenceType;
use App\Models\Vehicle;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Vehicle> */
class VehicleFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => 'Dacia Logan',
            'plate' => fake()->unique()->numerify('#####-A-##'),
            'licence_type_id' => fn () => LicenceType::query()->where('code', 'B')->value('id')
                ?? LicenceType::factory()->b()->create()->id,
            'status' => 'active',
        ];
    }
}
