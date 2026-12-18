<?php

namespace App\Http\Resources;

use App\Models\Lesson;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Lesson */
class LessonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'status' => $this->status,
            'starts_at' => $this->starts_at->toIso8601String(),
            'ends_at' => $this->ends_at->toIso8601String(),
            'duration_minutes' => $this->duration_minutes,
            'student' => ['id' => $this->student->id, 'name' => $this->student->user->name],
            'instructor' => $this->instructor ? ['id' => $this->instructor->id, 'name' => $this->instructor->name] : null,
            'vehicle' => $this->vehicle ? ['id' => $this->vehicle->id, 'name' => $this->vehicle->name, 'plate' => $this->vehicle->plate] : null,
            'note' => $this->note,
            'refusal_reason' => $this->refusal_reason,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
