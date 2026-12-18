<?php

namespace App\Actions\Lessons;

use App\Models\Lesson;
use App\Models\User;
use App\Notifications\LessonRefused;
use App\Services\Notifier;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RefuseLessonAction
{
    public function __construct(private Notifier $notifier) {}

    public function execute(Lesson $lesson, User $staff, string $reason): Lesson
    {
        $lesson = DB::transaction(function () use ($lesson, $staff, $reason) {
            $lesson = Lesson::query()->lockForUpdate()->findOrFail($lesson->id);

            if ($lesson->status !== 'requested') {
                throw ValidationException::withMessages(['status' => __('messages.lessons.only_requested')]);
            }

            $lesson->update(['status' => 'refused', 'refusal_reason' => $reason, 'approved_by' => $staff->id]);

            return $lesson;
        });

        $this->notifier->send($lesson->student->user, new LessonRefused($lesson));

        return $lesson;
    }
}
