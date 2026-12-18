<?php

namespace App\Rules;

use App\Models\User;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class IsInstructor implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! User::query()->whereKey($value)->role('instructor')->exists()) {
            $fail(__('messages.students.instructor_invalid'));
        }
    }
}
