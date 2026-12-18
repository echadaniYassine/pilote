<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['student_id', 'type', 'date', 'result', 'attempt', 'recorded_by'])]
class Exam extends Model
{
    use HasFactory;

    public const TYPES = ['theory', 'practical'];

    public const RESULTS = ['pending', 'passed', 'failed'];

    protected function casts(): array
    {
        return [
            'date' => 'date',
            'attempt' => 'integer',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }
}
