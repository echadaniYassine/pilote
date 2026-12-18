<?php

namespace App\Http\Requests\Lessons;

use App\Models\Lesson;
use App\Rules\IsInstructor;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ApproveLessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('approve', $this->route('lesson'));
    }

    public function rules(): array
    {
        /** @var Lesson $lesson */
        $lesson = $this->route('lesson');
        $practice = $lesson->type === 'practice';

        return [
            'instructor_id' => [$practice ? 'required' : 'nullable', 'integer', new IsInstructor],
            'vehicle_id' => [$practice ? 'required' : 'nullable', 'integer', Rule::exists('vehicles', 'id')],
        ];
    }

    public function messages(): array
    {
        return ['vehicle_id.required' => __('messages.lessons.vehicle_required')];
    }
}
