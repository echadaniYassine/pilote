<?php

namespace App\Http\Requests\Tickets;

use Illuminate\Foundation\Http\FormRequest;

class ReplyTicketRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('reply', $this->route('ticket'));
    }

    public function rules(): array
    {
        return ['message' => ['required', 'string', 'max:5000']];
    }
}
