<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['student_id', 'amount_cents', 'method', 'source', 'receipt_path', 'receipt_original_name', 'receipt_mime', 'status', 'rejection_reason', 'verified_by', 'verified_at', 'created_by'])]
#[Hidden(['receipt_path'])]
class Payment extends Model
{
    use HasFactory;

    public const METHODS = ['transfer', 'cash'];

    public const STATUSES = ['pending', 'valid', 'rejected'];

    protected function casts(): array
    {
        return [
            'amount_cents' => 'integer',
            'verified_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function verifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->can('payments.verify') || $user->can('payments.record')) {
            return $query;
        }

        return $query->whereHas('student', fn (Builder $s) => $s->where('user_id', $user->id));
    }

    public function hasReceipt(): bool
    {
        return $this->receipt_path !== null;
    }
}
