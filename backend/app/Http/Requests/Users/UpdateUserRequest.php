<?php

namespace App\Http\Requests\Users;

use App\Http\Middleware\SetLocale;
use App\Models\User;
use App\Support\Permissions;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('user'));
    }

    public function rules(): array
    {
        /** @var User $target */
        $target = $this->route('user');

        return [
            'name' => ['sometimes', 'string', 'max:120'],
            'email' => ['sometimes', 'string', 'email', 'max:190', Rule::unique('users', 'email')->ignore($target->id)],
            'role' => ['sometimes', 'string', Rule::in(Permissions::STAFF_ROLES)],
            'locale' => ['sometimes', 'string', Rule::in(SetLocale::SUPPORTED)],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                /** @var User $target */
                $target = $this->route('user');
                $role = $this->input('role');

                if ($role === null || $role === $target->roleName()) {
                    return;
                }

                if ($target->isStudent()) {
                    $validator->errors()->add('role', __('messages.users.student_role_fixed'));
                } elseif ($target->is($this->user()) && $target->hasRole('admin')) {
                    $validator->errors()->add('role', __('messages.users.cannot_demote_self'));
                }
            },
        ];
    }
}
