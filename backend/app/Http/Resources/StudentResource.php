<?php

namespace App\Http\Resources;

use App\Models\Student;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Student */
class StudentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->user->name,
            'email' => $this->user->email,
            'cin' => $this->cin,
            'phone' => $this->phone,
            'licence_type' => $this->licenceType ? [
                'id' => $this->licenceType->id,
                'code' => $this->licenceType->code,
                'name' => $this->licenceType->name,
            ] : null,
            'status' => $this->status,
            'instructor' => $this->instructor ? ['id' => $this->instructor->id, 'name' => $this->instructor->name] : null,
            'file_complete' => $this->isFileComplete(),
            'balance' => $this->balance(),
            'hours' => $this->hours(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
