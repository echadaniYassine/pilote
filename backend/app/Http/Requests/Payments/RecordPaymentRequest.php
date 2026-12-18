<?php

namespace App\Http\Requests\Payments;

use App\Models\Payment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RecordPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('record', Payment::class);
    }

    public function rules(): array
    {
        return [
            'student_id' => ['required', 'integer', Rule::exists('students', 'id')],
            'amount_cents' => ['required', 'integer', 'min:1', 'max:100000000'],
            'method' => ['required', 'string', Rule::in(Payment::METHODS)],
        ];
    }
}
