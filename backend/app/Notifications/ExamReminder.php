<?php

namespace App\Notifications;

use App\Models\Exam;

class ExamReminder extends AppNotification
{
    public function __construct(public Exam $exam) {}

    public function key(): string
    {
        return 'exam_reminder';
    }

    public function params(): array
    {
        return ['type' => $this->exam->type, 'date' => $this->exam->date->toDateString()];
    }

    public function link(): string
    {
        return '/exams';
    }
}
