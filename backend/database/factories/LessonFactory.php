<?php

namespace Database\Factories;

use App\Models\Lesson;
use App\Models\Student;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Lesson> */
class LessonFactory extends Factory
{
    public function definition(): array
    {
        $start = now()->addDays(2)->setTime(10, 0);

        return [
            'student_id' => Student::factory(),
            'type' => 'practice',
            'status' => 'requested',
            'starts_at' => $start,
            'ends_at' => $start->copy()->addHour(),
            'duration_minutes' => 60,
        ];
    }

    public function at(\DateTimeInterface $start, int $minutes = 60): static
    {
        return $this->state([
            'starts_at' => $start,
            'ends_at' => Carbon::instance($start)->addMinutes($minutes),
            'duration_minutes' => $minutes,
        ]);
    }

    public function completed(string $type = 'practice', int $minutes = 60): static
    {
        $start = now()->subDays(3)->setTime(9, 0);

        return $this->state([
            'type' => $type,
            'status' => 'completed',
            'starts_at' => $start,
            'ends_at' => $start->copy()->addMinutes($minutes),
            'duration_minutes' => $minutes,
        ]);
    }
}
