<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @property array $resource */
class PermissionMatrixResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return $this->resource;
    }
}
