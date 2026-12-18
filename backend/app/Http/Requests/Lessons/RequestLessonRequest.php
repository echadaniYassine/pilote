<?php

namespace App\Http\Requests\Lessons;

use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;

class RequestLessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('request', Lesson::class);
    }

    public function rules(): array
    {
        return [
            'starts_at' => ['required', 'date'],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}
