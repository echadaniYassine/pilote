<?php

namespace App\Http\Requests\Students;

use App\Http\Middleware\SetLocale;
use App\Models\Student;
use App\Rules\IsInstructor;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Student::class);
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:190', Rule::unique('users', 'email')],
            'cin' => ['required', 'string', 'regex:/^[A-Za-z]{1,2}\d{3,8}$/', Rule::unique('students', 'cin')],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+ ().-]{6,30}$/'],
            'licence_type_id' => ['required', 'integer', Rule::exists('licence_types', 'id')],
            'instructor_id' => ['nullable', 'integer', new IsInstructor],
            'locale' => ['sometimes', 'string', Rule::in(SetLocale::SUPPORTED)],
        ];
    }
}
