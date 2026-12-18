<?php

namespace App\Http\Requests\Settings;

use App\Models\Setting;
use App\Support\Uploads;
use Illuminate\Foundation\Http\FormRequest;

class UploadCertificateImageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', Setting::class);
    }

    public function rules(): array
    {
        return ['file' => Uploads::imageRules()];
    }
}
