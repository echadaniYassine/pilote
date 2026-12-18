<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['name', 'plate', 'licence_type_id', 'status'])]
class Vehicle extends Model
{
    use HasFactory;

    public const STATUSES = ['active', 'maintenance', 'retired'];

    public function licenceType(): BelongsTo
    {
        return $this->belongsTo(LicenceType::class);
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class);
    }
}
