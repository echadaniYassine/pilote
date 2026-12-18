<?php

namespace App\Notifications;

use App\Models\Lesson;

class LessonRefused extends AppNotification
{
    public function __construct(public Lesson $lesson) {}

    public function key(): string
    {
        return 'lesson_refused';
    }

    public function params(): array
    {
        return ['date' => $this->lesson->starts_at->toDateString(), 'time' => $this->lesson->starts_at->format('H:i'), 'reason' => (string) $this->lesson->refusal_reason];
    }

    public function link(): string
    {
        return '/lessons';
    }
}
