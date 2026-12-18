<?php

namespace App\Http\Requests\Settings;

use Illuminate\Foundation\Http\FormRequest;

class UpdateLicenceTypeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('licence_type'));
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:100'],
            'theory_hours' => ['sometimes', 'integer', 'between:0,500'],
            'practice_hours' => ['sometimes', 'integer', 'between:0,500'],
            'price_cents' => ['sometimes', 'integer', 'between:0,100000000'],
        ];
    }
}
