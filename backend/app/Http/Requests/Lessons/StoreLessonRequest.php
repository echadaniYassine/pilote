<?php

namespace App\Http\Requests\Lessons;

use App\Models\Lesson;
use App\Rules\IsInstructor;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Lesson::class);
    }

    public function rules(): array
    {
        return [
            'student_id' => ['required', 'integer', Rule::exists('students', 'id')],
            'type' => ['required', 'string', Rule::in(Lesson::TYPES)],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'instructor_id' => ['nullable', 'required_if:type,practice', 'integer', new IsInstructor],
            'vehicle_id' => ['nullable', 'required_if:type,practice', 'integer', Rule::exists('vehicles', 'id')],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return ['vehicle_id.required_if' => __('messages.lessons.vehicle_required')];
    }
}
