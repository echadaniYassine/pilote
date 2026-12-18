<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/** Hours and price are editable settings for the demo school, not official values. */
#[Fillable(['code', 'name', 'theory_hours', 'practice_hours', 'price_cents'])]
class LicenceType extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'theory_hours' => 'integer',
            'practice_hours' => 'integer',
            'price_cents' => 'integer',
        ];
    }
}
