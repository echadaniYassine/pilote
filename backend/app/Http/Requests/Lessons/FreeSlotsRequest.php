<?php

namespace App\Http\Requests\Lessons;

use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;

class FreeSlotsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('request', Lesson::class);
    }

    public function rules(): array
    {
        return ['date' => ['required', 'date_format:Y-m-d']];
    }
}
