<?php

namespace App\Http\Requests\Payments;

use App\Models\Payment;
use App\Support\Uploads;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Payment::class);
    }

    public function rules(): array
    {
        return [
            'amount_cents' => ['required', 'integer', 'min:1', 'max:100000000'],
            'method' => ['required', 'string', Rule::in(Payment::METHODS)],
            'file' => Uploads::rules(),
        ];
    }
}
