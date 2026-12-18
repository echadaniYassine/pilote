<?php

namespace App\Actions\Lessons;

use App\Models\Lesson;
use App\Models\Student;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\LessonScheduler;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class CreateLessonAction
{
    public function __construct(private LessonScheduler $scheduler) {}

    /** Staff books a lesson directly (approved), with the same double-booking check. */
    public function execute(array $data, User $creator): Lesson
    {
        $startsAt = CarbonImmutable::parse($data['starts_at'])->setTimezone(config('app.timezone'));
        $endsAt = CarbonImmutable::parse($data['ends_at'])->setTimezone(config('app.timezone'));

        return DB::transaction(function () use ($data, $creator, $startsAt, $endsAt) {
            $student = Student::findOrFail($data['student_id']);
            $instructorId = $data['instructor_id'] ?? null;
            $vehicleId = $data['vehicle_id'] ?? null;

            if ($vehicleId) {
                $this->scheduler->assertVehicleUsable(Vehicle::findOrFail($vehicleId), $student);
            }

            $this->scheduler->assertFree($startsAt, $endsAt, $student->id, $instructorId, $vehicleId);

            return Lesson::create([
                'student_id' => $student->id,
                'instructor_id' => $instructorId,
                'vehicle_id' => $vehicleId,
                'type' => $data['type'],
                'status' => 'approved',
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
                'duration_minutes' => (int) $startsAt->diffInMinutes($endsAt),
                'note' => $data['note'] ?? null,
                'approved_by' => $creator->id,
            ]);
        });
    }
}
