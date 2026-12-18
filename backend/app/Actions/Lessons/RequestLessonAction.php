<?php

namespace App\Actions\Lessons;

use App\Models\Lesson;
use App\Models\Student;
use App\Services\LessonScheduler;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RequestLessonAction
{
    public function __construct(private LessonScheduler $scheduler) {}

    /** A student asks for one free practice slot; the secretary approves it later. */
    public function execute(Student $student, CarbonImmutable $startsAt, ?string $note = null): Lesson
    {
        if (! $startsAt->isFuture()) {
            throw ValidationException::withMessages(['starts_at' => __('messages.lessons.in_past')]);
        }

        if (! $this->scheduler->isSlotStart($startsAt)) {
            throw ValidationException::withMessages(['starts_at' => __('messages.lessons.outside_opening_hours')]);
        }

        return DB::transaction(function () use ($student, $startsAt, $note) {
            $student = Student::query()->lockForUpdate()->findOrFail($student->id);

            $slot = $this->scheduler->freeSlots($student, $startsAt)
                ->first(fn (array $s) => CarbonImmutable::parse($s['starts_at'])->equalTo($startsAt));

            if (! $slot || ! $slot['available']) {
                throw ValidationException::withMessages(['starts_at' => __('messages.lessons.slot_unavailable')]);
            }

            $minutes = $this->scheduler->lessonMinutes();

            return Lesson::create([
                'student_id' => $student->id,
                'type' => 'practice',
                'status' => 'requested',
                'starts_at' => $startsAt,
                'ends_at' => $startsAt->addMinutes($minutes),
                'duration_minutes' => $minutes,
                'note' => $note,
            ]);
        });
    }
}
