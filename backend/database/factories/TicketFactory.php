<?php

namespace Database\Factories;

use App\Models\Student;
use App\Models\Ticket;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Ticket> */
class TicketFactory extends Factory
{
    public function definition(): array
    {
        return [
            'student_id' => Student::factory(),
            'subject' => 'Question about my lessons',
            'message' => 'When can I book my next lesson?',
            'status' => 'open',
        ];
    }
}
