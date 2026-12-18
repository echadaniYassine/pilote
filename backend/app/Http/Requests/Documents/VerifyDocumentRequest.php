<?php

namespace App\Http\Requests\Documents;

use Illuminate\Foundation\Http\FormRequest;

class VerifyDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('verify', $this->route('document'));
    }

    public function rules(): array
    {
        return [
            'status' => ['required', 'string', 'in:valid,rejected'],
            'reason' => ['nullable', 'required_if:status,rejected', 'string', 'max:500'],
        ];
    }
}
