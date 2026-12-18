<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['student_id', 'type', 'path', 'original_name', 'mime', 'size', 'status', 'rejection_reason', 'uploaded_by', 'verified_by', 'verified_at'])]
#[Hidden(['path'])]
class Document extends Model
{
    use HasFactory;

    public const STATUSES = ['pending', 'valid', 'rejected'];

    protected function casts(): array
    {
        return [
            'size' => 'integer',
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
}
