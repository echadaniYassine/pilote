<?php

namespace Database\Factories;

use App\Models\LicenceType;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<LicenceType> */
class LicenceTypeFactory extends Factory
{
    public function definition(): array
    {
        return [
            'code' => fake()->unique()->lexify('??'),
            'name' => 'Licence '.fake()->word(),
            'theory_hours' => 20,
            'practice_hours' => 20,
            'price_cents' => 350000,
        ];
    }

    public function b(): static
    {
        return $this->state(['code' => 'B', 'name' => 'Licence B']);
    }

    public function a(): static
    {
        return $this->state(['code' => 'A', 'name' => 'Licence A', 'price_cents' => 250000]);
    }
}
