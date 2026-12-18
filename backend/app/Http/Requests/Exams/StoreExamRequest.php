<?php

namespace App\Http\Requests\Exams;

use App\Models\Exam;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreExamRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Exam::class);
    }

    public function rules(): array
    {
        return [
            'student_id' => ['required', 'integer', Rule::exists('students', 'id')],
            'type' => ['required', 'string', Rule::in(Exam::TYPES)],
            'date' => ['required', 'date_format:Y-m-d'],
            'result' => ['sometimes', 'string', Rule::in(Exam::RESULTS)],
        ];
    }
}
