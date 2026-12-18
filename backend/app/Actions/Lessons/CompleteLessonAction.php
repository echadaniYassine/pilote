<?php

namespace App\Actions\Lessons;

use App\Models\Lesson;
use Illuminate\Validation\ValidationException;

class CompleteLessonAction
{
    /** A completed lesson counts toward the student's hours. */
    public function execute(Lesson $lesson): Lesson
    {
        if ($lesson->status !== 'approved') {
            throw ValidationException::withMessages(['status' => __('messages.lessons.only_approved')]);
        }

        $lesson->update(['status' => 'completed']);

        return $lesson;
    }
}
