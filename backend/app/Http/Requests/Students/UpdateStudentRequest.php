<?php

namespace App\Http\Requests\Students;

use App\Models\Student;
use App\Rules\IsInstructor;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('student'));
    }

    public function rules(): array
    {
        /** @var Student $student */
        $student = $this->route('student');

        return [
            'name' => ['sometimes', 'string', 'max:120'],
            'email' => ['sometimes', 'string', 'email', 'max:190', Rule::unique('users', 'email')->ignore($student->user_id)],
            'cin' => ['sometimes', 'string', 'regex:/^[A-Za-z]{1,2}\d{3,8}$/', Rule::unique('students', 'cin')->ignore($student->id)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30', 'regex:/^[0-9+ ().-]{6,30}$/'],
            'licence_type_id' => ['sometimes', 'integer', Rule::exists('licence_types', 'id')],
            'instructor_id' => ['sometimes', 'nullable', 'integer', new IsInstructor],
            'status' => ['sometimes', 'string', Rule::in(Student::STATUSES)],
        ];
    }
}
