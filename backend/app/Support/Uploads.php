<?php

namespace App\Support;

/** Shared upload rules for documents and payment receipts. */
final class Uploads
{
    public const MAX_KB = 300;

    public const MIMETYPES = ['image/jpeg', 'image/png', 'application/pdf'];

    public const EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf'];

    public static function rules(bool $required = true): array
    {
        return [
            $required ? 'required' : 'nullable',
            'file',
            'max:'.self::MAX_KB,
            'mimes:'.implode(',', self::EXTENSIONS),
            'mimetypes:'.implode(',', self::MIMETYPES),
        ];
    }

    public static function imageRules(): array
    {
        return ['required', 'file', 'max:'.self::MAX_KB, 'mimes:jpg,jpeg,png', 'mimetypes:image/jpeg,image/png'];
    }
}
