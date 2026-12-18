<?php

namespace App\Http\Resources;

use App\Models\Document;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Document */
class DocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'student_id' => $this->student_id,
            'type' => $this->type,
            'original_name' => $this->original_name,
            'size' => $this->size,
            'mime' => $this->mime,
            'status' => $this->status,
            'rejection_reason' => $this->rejection_reason,
            'verified_by' => $this->verifier ? ['id' => $this->verifier->id, 'name' => $this->verifier->name] : null,
            'verified_at' => $this->verified_at?->toIso8601String(),
            'download_url' => "/api/documents/{$this->id}/download",
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
