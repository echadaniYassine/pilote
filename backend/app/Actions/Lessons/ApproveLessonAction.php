<?php

namespace App\Actions\Lessons;

use App\Models\Lesson;
use App\Models\User;
use App\Models\Vehicle;
use App\Notifications\LessonApproved;
use App\Services\Notifier;
use App\Services\LessonScheduler;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ApproveLessonAction
{
    public function __construct(private LessonScheduler $scheduler, private Notifier $notifier) {}

    /** Assigns an instructor (and a vehicle for practice) after the double-booking check. */
    public function execute(Lesson $lesson, User $approver, ?int $instructorId, ?int $vehicleId): Lesson
    {
        $lesson = DB::transaction(function () use ($lesson, $approver, $instructorId, $vehicleId) {
            $lesson = Lesson::query()->with('student')->lockForUpdate()->findOrFail($lesson->id);

            if ($lesson->status !== 'requested') {
                throw ValidationException::withMessages(['status' => __('messages.lessons.only_requested')]);
            }

            if ($vehicleId) {
                $this->scheduler->assertVehicleUsable(Vehicle::findOrFail($vehicleId), $lesson->student);
            }

            $this->scheduler->assertFree($lesson->starts_at, $lesson->ends_at, $lesson->student_id, $instructorId, $vehicleId, $lesson->id);

            $lesson->update([
                'status' => 'approved',
                'instructor_id' => $instructorId,
                'vehicle_id' => $vehicleId,
                'refusal_reason' => null,
                'approved_by' => $approver->id,
            ]);

            // First practice lesson: the instructor becomes the student's instructor.
            if ($instructorId && $lesson->student->instructor_id === null) {
                $lesson->student->update(['instructor_id' => $instructorId]);
            }

            return $lesson;
        });

        $this->notifier->send($lesson->student->user, new LessonApproved($lesson));

        return $lesson;
    }
}
