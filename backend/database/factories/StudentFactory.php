<?php

namespace Database\Factories;

use App\Models\LicenceType;
use App\Models\Student;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Student> */
class StudentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'cin' => strtoupper(fake()->unique()->bothify('??######')),
            'phone' => '06'.fake()->numerify('########'),
            'licence_type_id' => fn () => LicenceType::query()->where('code', 'B')->value('id')
                ?? LicenceType::factory()->b()->create()->id,
            'instructor_id' => null,
            'status' => 'active',
        ];
    }

    public function configure(): static
    {
        return $this->afterCreating(function (Student $student) {
            if (! $student->user->hasRole('student')) {
                $student->user->assignRole('student');
            }
        });
    }
}
