<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @property array{eligible: bool, missing: array, data: array} $resource */
class CertificateResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'eligible' => $this->resource['eligible'],
            'missing' => $this->resource['missing'],
            'data' => $this->resource['data'],
        ];
    }
}
