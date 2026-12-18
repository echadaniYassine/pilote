<?php

namespace App\Notifications;

use App\Models\Lesson;

class LessonApproved extends AppNotification
{
    public function __construct(public Lesson $lesson) {}

    public function key(): string
    {
        return 'lesson_approved';
    }

    public function params(): array
    {
        return ['date' => $this->lesson->starts_at->toDateString(), 'time' => $this->lesson->starts_at->format('H:i')];
    }

    public function link(): string
    {
        return '/lessons';
    }
}
