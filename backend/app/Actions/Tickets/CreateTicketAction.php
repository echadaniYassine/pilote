<?php

namespace App\Actions\Tickets;

use App\Models\Student;
use App\Models\Ticket;

class CreateTicketAction
{
    public function execute(Student $student, string $subject, string $message): Ticket
    {
        return Ticket::create([
            'student_id' => $student->id,
            'subject' => $subject,
            'message' => $message,
            'status' => 'open',
        ]);
    }
}
