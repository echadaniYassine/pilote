<?php

namespace App\Http\Requests\Documents;

use App\Models\Document;
use App\Services\SettingsService;
use App\Support\Uploads;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('upload', [Document::class, $this->route('student')]);
    }

    public function rules(): array
    {
        $types = array_column(app(SettingsService::class)->requiredDocuments(), 'type');

        return [
            'type' => ['required', 'string', Rule::in($types)],
            'file' => Uploads::rules(),
        ];
    }

    public function messages(): array
    {
        return ['type.in' => __('messages.documents.type_not_required')];
    }
}
