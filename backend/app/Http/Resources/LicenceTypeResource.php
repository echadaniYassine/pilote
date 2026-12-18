<?php

namespace App\Http\Resources;

use App\Models\LicenceType;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin LicenceType */
class LicenceTypeResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'theory_hours' => $this->theory_hours,
            'practice_hours' => $this->practice_hours,
            'price_cents' => $this->price_cents,
        ];
    }
}
