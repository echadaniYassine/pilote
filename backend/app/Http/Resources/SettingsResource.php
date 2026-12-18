<?php

namespace App\Http\Resources;

use App\Services\SettingsService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @property SettingsService $resource */
class SettingsResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $settings = $this->resource;
        $certificate = $settings->get('certificate');

        return [
            'school' => $settings->get('school'),
            'required_documents' => $settings->requiredDocuments(),
            'certificate' => [
                'school_name' => $certificate['school_name'] ?: $settings->schoolName(),
                'wording' => $certificate['wording'],
                'stamp_text' => $certificate['stamp_text'],
                'has_logo' => ! empty($certificate['logo_path']),
                'has_signature' => ! empty($certificate['signature_path']),
            ],
            'channels' => $settings->get('channels'),
            'planning' => $settings->get('planning'),
        ];
    }
}
