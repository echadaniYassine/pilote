<?php

namespace App\Http\Requests\Payments;

use Illuminate\Foundation\Http\FormRequest;

class VerifyPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('verify', $this->route('payment'));
    }

    public function rules(): array
    {
        return [
            'status' => ['required', 'string', 'in:valid,rejected'],
            'reason' => ['nullable', 'required_if:status,rejected', 'string', 'max:500'],
        ];
    }
}
