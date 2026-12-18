<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['student_id', 'instructor_id', 'vehicle_id', 'type', 'status', 'starts_at', 'ends_at', 'duration_minutes', 'note', 'refusal_reason', 'approved_by'])]
class Lesson extends Model
{
    use HasFactory;

    public const TYPES = ['theory', 'practice'];

    public const STATUSES = ['requested', 'approved', 'refused', 'completed', 'cancelled'];

    /** Statuses that occupy an instructor, a vehicle and a student. */
    public const BOOKED = ['approved', 'completed'];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'duration_minutes' => 'integer',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'instructor_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function scopeOverlapping(Builder $query, $startsAt, $endsAt): Builder
    {
        return $query->where('starts_at', '<', $endsAt)->where('ends_at', '>', $startsAt);
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->can('schedule.view_all')) {
            return $query;
        }

        if ($user->can('schedule.view_own')) {
            return $query->where(function (Builder $q) use ($user) {
                $q->where('instructor_id', $user->id)
                    ->orWhereHas('student', fn (Builder $s) => $s->where('user_id', $user->id));
            });
        }

        return $query->whereRaw('1 = 0');
    }
}
