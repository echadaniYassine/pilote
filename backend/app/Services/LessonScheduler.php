<?php

namespace App\Services;

use App\Exceptions\BookingConflictException;
use App\Models\Lesson;
use App\Models\Student;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Booking rules: one student, one instructor and one vehicle per lesson, never two
 * booked lessons overlapping for the same instructor, vehicle or student.
 */
class LessonScheduler
{
    public function __construct(private SettingsService $settings) {}

    /**
     * Must run inside a transaction. Locks the instructor, vehicle and student rows so two
     * concurrent approvals for the same resources are serialized, then checks overlaps.
     *
     * @throws BookingConflictException
     */
    public function assertFree(CarbonInterface $startsAt, CarbonInterface $endsAt, int $studentId, ?int $instructorId, ?int $vehicleId, ?int $exceptLessonId = null): void
    {
        if ($instructorId) {
            User::query()->whereKey($instructorId)->lockForUpdate()->first();
        }
        if ($vehicleId) {
            Vehicle::query()->whereKey($vehicleId)->lockForUpdate()->first();
        }
        Student::query()->whereKey($studentId)->lockForUpdate()->first();

        $booked = Lesson::query()
            ->whereIn('status', Lesson::BOOKED)
            ->overlapping($startsAt, $endsAt)
            ->when($exceptLessonId, fn ($q) => $q->whereKeyNot($exceptLessonId))
            ->where(function ($q) use ($studentId, $instructorId, $vehicleId) {
                $q->where('student_id', $studentId);
                if ($instructorId) {
                    $q->orWhere('instructor_id', $instructorId);
                }
                if ($vehicleId) {
                    $q->orWhere('vehicle_id', $vehicleId);
                }
            })
            ->get(['id', 'student_id', 'instructor_id', 'vehicle_id']);

        $conflicts = [];
        if ($instructorId && $booked->contains('instructor_id', $instructorId)) {
            $conflicts[] = 'instructor';
        }
        if ($vehicleId && $booked->contains('vehicle_id', $vehicleId)) {
            $conflicts[] = 'vehicle';
        }
        if ($booked->contains('student_id', $studentId)) {
            $conflicts[] = 'student';
        }

        if ($conflicts) {
            throw new BookingConflictException($conflicts);
        }
    }

    /** A vehicle can be used only if it is in service and matches the student's licence. */
    public function assertVehicleUsable(Vehicle $vehicle, Student $student): void
    {
        if ($vehicle->status !== 'active' || (int) $vehicle->licence_type_id !== (int) $student->licence_type_id) {
            throw ValidationException::withMessages(['vehicle_id' => __('messages.lessons.vehicle_unavailable')]);
        }
    }

    public function lessonMinutes(): int
    {
        return (int) $this->settings->get('planning.lesson_minutes', 60);
    }

    /**
     * Practice slots of one day inside the opening hours, with availability for this student:
     * free when it is in the future, the student has nothing at that time, and at least one
     * instructor and one vehicle of the student's licence type are still free.
     *
     * @return Collection<int, array{starts_at: string, ends_at: string, available: bool}>
     */
    public function freeSlots(Student $student, CarbonInterface $date): Collection
    {
        $slots = $this->slotsFor($date);
        if ($slots->isEmpty()) {
            return collect();
        }

        $dayStart = $slots->first()[0];
        $dayEnd = $slots->last()[1];

        $lessons = Lesson::query()
            ->whereIn('status', [...Lesson::BOOKED, 'requested'])
            ->overlapping($dayStart, $dayEnd)
            ->get(['id', 'student_id', 'instructor_id', 'vehicle_id', 'status', 'starts_at', 'ends_at']);

        $instructors = User::role('instructor')->count();
        $vehicles = Vehicle::query()->where('status', 'active')->where('licence_type_id', $student->licence_type_id)->pluck('id');

        return $slots->map(function (array $slot) use ($lessons, $student, $instructors, $vehicles) {
            [$start, $end] = $slot;
            $overlapping = $lessons->filter(fn (Lesson $l) => $l->starts_at < $end && $l->ends_at > $start);
            $booked = $overlapping->whereIn('status', Lesson::BOOKED);

            $available = $start->isFuture()
                && ! $overlapping->contains('student_id', $student->id)
                && $booked->whereNotNull('instructor_id')->pluck('instructor_id')->unique()->count() < $instructors
                && $vehicles->diff($booked->pluck('vehicle_id')->filter())->isNotEmpty();

            return [
                'starts_at' => $start->toIso8601String(),
                'ends_at' => $end->toIso8601String(),
                'available' => $available,
            ];
        })->values();
    }

    /** Is this exact start time one of the day's slots? */
    public function isSlotStart(CarbonInterface $startsAt): bool
    {
        return $this->slotsFor($startsAt)->contains(fn (array $slot) => $slot[0]->equalTo($startsAt));
    }

    /** @return Collection<int, array{0: CarbonImmutable, 1: CarbonImmutable}> */
    private function slotsFor(CarbonInterface $date): Collection
    {
        $planning = $this->settings->get('planning');
        $day = CarbonImmutable::parse($date->format('Y-m-d'), config('app.timezone'));

        if (! in_array($day->isoWeekday(), $planning['days'] ?? [], true)) {
            return collect();
        }

        $minutes = $this->lessonMinutes();
        $slots = collect();

        foreach ($planning['opening_hours'] ?? [] as [$open, $close]) {
            $cursor = $day->setTimeFromTimeString($open);
            $closing = $day->setTimeFromTimeString($close);
            while ($cursor->addMinutes($minutes) <= $closing) {
                $slots->push([$cursor, $cursor->addMinutes($minutes)]);
                $cursor = $cursor->addMinutes($minutes);
            }
        }

        return $slots;
    }
}
