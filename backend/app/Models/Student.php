<?php

namespace App\Models;

use App\Services\SettingsService;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A student file: one user with the student role plus school data. */
#[Fillable(['user_id', 'cin', 'phone', 'licence_type_id', 'instructor_id', 'status'])]
class Student extends Model
{
    use HasFactory;

    public const STATUSES = ['active', 'completed', 'archived'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function licenceType(): BelongsTo
    {
        return $this->belongsTo(LicenceType::class);
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'instructor_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(Document::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function exams(): HasMany
    {
        return $this->hasMany(Exam::class);
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class);
    }

    /** Adds theory_minutes and practice_minutes (completed lessons) for lists. */
    public function scopeWithHours(Builder $query): Builder
    {
        return $query
            ->withSum(['lessons as theory_minutes' => fn (Builder $q) => $q->where('status', 'completed')->where('type', 'theory')], 'duration_minutes')
            ->withSum(['lessons as practice_minutes' => fn (Builder $q) => $q->where('status', 'completed')->where('type', 'practice')], 'duration_minutes');
    }

    /** Adds paid_cents (sum of valid payments) for lists without N+1 queries. */
    public function scopeWithPaid(Builder $query): Builder
    {
        return $query->withSum(['payments as paid_cents' => fn (Builder $q) => $q->where('status', 'valid')], 'amount_cents');
    }

    /** Sum of valid payments, read from the database (pending and rejected do not count). */
    public function paidCents(): int
    {
        return (int) $this->payments()->where('status', 'valid')->sum('amount_cents');
    }

    /** Licence price minus valid payments, never below zero. */
    public function remainingCents(): int
    {
        return max(0, (int) ($this->licenceType?->price_cents ?? 0) - $this->paidCents());
    }

    /** Students the given user is allowed to see in lists. */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->can('students.view_all')) {
            return $query;
        }

        if ($user->can('students.view_own')) {
            return $query->where(function (Builder $q) use ($user) {
                $q->where('students.user_id', $user->id)->orWhere('students.instructor_id', $user->id);
            });
        }

        return $query->whereRaw('1 = 0');
    }

    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        if (! $term) {
            return $query;
        }

        return $query->where(function (Builder $q) use ($term) {
            $q->where('cin', 'like', "%{$term}%")
                ->orWhereHas('user', fn (Builder $u) => $u->where('name', 'like', "%{$term}%")->orWhere('email', 'like', "%{$term}%"));
        });
    }

    /**
     * Status of each required document type: valid if one upload was verified as valid,
     * otherwise the status of the latest upload, or "missing".
     *
     * @return array<int, array{type: string, label: string, status: string}>
     */
    public function requiredDocumentStatuses(): array
    {
        $documents = $this->relationLoaded('documents') ? $this->documents : $this->documents()->get();

        return array_map(function (array $required) use ($documents) {
            $ofType = $documents->where('type', $required['type']);
            $status = match (true) {
                $ofType->contains('status', 'valid') => 'valid',
                $ofType->isEmpty() => 'missing',
                default => $ofType->sortByDesc('id')->first()->status,
            };

            return $required + ['status' => $status];
        }, app(SettingsService::class)->requiredDocuments());
    }

    /** Complete when every required document has a verified, valid upload. */
    public function isFileComplete(): bool
    {
        return collect($this->requiredDocumentStatuses())->every(fn ($doc) => $doc['status'] === 'valid');
    }

    /** @return array{price_cents: int, paid_cents: int, remaining_cents: int} */
    public function balance(): array
    {
        $price = (int) ($this->licenceType?->price_cents ?? 0);
        $paid = array_key_exists('paid_cents', $this->attributes)
            ? (int) $this->attributes['paid_cents']
            : $this->paidCents();

        return [
            'price_cents' => $price,
            'paid_cents' => $paid,
            'remaining_cents' => max(0, $price - $paid),
        ];
    }

    /** @return array{theory: int, practice: int} minutes of completed lessons */
    public function completedMinutes(): array
    {
        if (array_key_exists('theory_minutes', $this->attributes)) {
            return [
                'theory' => (int) $this->attributes['theory_minutes'],
                'practice' => (int) ($this->attributes['practice_minutes'] ?? 0),
            ];
        }

        $minutes = $this->lessons()->where('status', 'completed')
            ->selectRaw('type, SUM(duration_minutes) as minutes')->groupBy('type')->pluck('minutes', 'type');

        return ['theory' => (int) ($minutes['theory'] ?? 0), 'practice' => (int) ($minutes['practice'] ?? 0)];
    }

    /** @return array{theory_done: float|int, theory_required: int, practice_done: float|int, practice_required: int} */
    public function hours(): array
    {
        $minutes = $this->completedMinutes();

        return [
            'theory_done' => round($minutes['theory'] / 60, 1),
            'theory_required' => (int) ($this->licenceType?->theory_hours ?? 0),
            'practice_done' => round($minutes['practice'] / 60, 1),
            'practice_required' => (int) ($this->licenceType?->practice_hours ?? 0),
        ];
    }
}
