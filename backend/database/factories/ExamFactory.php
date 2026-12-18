<?php

namespace Database\Factories;

use App\Models\Exam;
use App\Models\Student;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Exam> */
class ExamFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => Student::factory(),
            'type' => 'theory',
            'date' => now()->addWeek()->toDateString(),
            'result' => 'pending',
            'attempt' => 1,
        ];
    }
}
