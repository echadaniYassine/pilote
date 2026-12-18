<?php

namespace App\Actions\Lessons;

use App\Models\Lesson;
use Illuminate\Validation\ValidationException;

class CancelLessonAction
{
    public function execute(Lesson $lesson): Lesson
    {
        if (! in_array($lesson->status, ['requested', 'approved'], true)) {
            throw ValidationException::withMessages(['status' => __('messages.lessons.not_cancellable')]);
        }

        $lesson->update(['status' => 'cancelled']);

        return $lesson;
    }
}
