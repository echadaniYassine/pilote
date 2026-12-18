<?php

namespace App\Actions\Lessons;

use App\Models\Lesson;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RefuseLessonAction
{
    public function execute(Lesson $lesson, User $staff, string $reason): Lesson
    {
        return DB::transaction(function () use ($lesson, $staff, $reason) {
            $lesson = Lesson::query()->lockForUpdate()->findOrFail($lesson->id);

            if ($lesson->status !== 'requested') {
                throw ValidationException::withMessages(['status' => __('messages.lessons.only_requested')]);
            }

            $lesson->update(['status' => 'refused', 'refusal_reason' => $reason, 'approved_by' => $staff->id]);

            return $lesson;
        });
    }
}
