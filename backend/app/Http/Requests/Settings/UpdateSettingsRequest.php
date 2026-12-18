<?php

namespace App\Http\Requests\Settings;

use App\Models\Setting;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', Setting::class);
    }

    public function rules(): array
    {
        return [
            'school' => ['sometimes', 'array:name,city,address,phone'],
            'school.name' => ['sometimes', 'required', 'string', 'max:120'],
            'school.city' => ['sometimes', 'nullable', 'string', 'max:120'],
            'school.address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'school.phone' => ['sometimes', 'nullable', 'string', 'max:30'],

            'required_documents' => ['sometimes', 'array', 'min:1', 'max:20'],
            'required_documents.*.type' => ['required', 'string', 'max:50', 'regex:/^[a-z0-9_]+$/', 'distinct'],
            'required_documents.*.label' => ['nullable', 'string', 'max:100'],

            'certificate' => ['sometimes', 'array:school_name,wording,stamp_text'],
            'certificate.school_name' => ['sometimes', 'nullable', 'string', 'max:120'],
            'certificate.wording' => ['sometimes', 'required', 'string', 'max:2000'],
            'certificate.stamp_text' => ['sometimes', 'nullable', 'string', 'max:200'],

            'channels' => ['sometimes', 'array:email,sms,whatsapp'],
            'channels.email' => ['sometimes', 'boolean'],
            'channels.sms' => ['sometimes', 'boolean'],
            'channels.whatsapp' => ['sometimes', 'boolean'],

            'planning' => ['sometimes', 'array:opening_hours,days,lesson_minutes'],
            'planning.opening_hours' => ['sometimes', 'array', 'min:1', 'max:4'],
            'planning.opening_hours.*' => ['array', 'size:2'],
            'planning.opening_hours.*.*' => ['date_format:H:i'],
            'planning.days' => ['sometimes', 'array', 'min:1'],
            'planning.days.*' => ['integer', 'between:1,7', 'distinct'],
            'planning.lesson_minutes' => ['sometimes', 'integer', 'in:30,45,60,90,120'],
        ];
    }
}
