<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['student_id', 'subject', 'message', 'status'])]
class Ticket extends Model
{
    use HasFactory;

    public const STATUSES = ['open', 'answered', 'closed'];

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function replies(): HasMany
    {
        return $this->hasMany(TicketReply::class)->orderBy('id');
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->can('tickets.answer')) {
            return $query;
        }

        return $query->whereHas('student', fn (Builder $s) => $s->where('user_id', $user->id));
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->student->user_id === $user->id;
    }
}
