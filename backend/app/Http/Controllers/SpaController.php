<?php

namespace App\Http\Controllers;

use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Serves the React build (public/spa/index.html) for every non-API path,
 * so client-side routes like /reset-password work on a hard refresh.
 */
class SpaController extends Controller
{
    public function __invoke(): BinaryFileResponse
    {
        $index = public_path('spa/index.html');

        abort_unless(is_file($index), 404);

        return response()->file($index, [
            'Content-Type' => 'text/html; charset=UTF-8',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
        ]);
    }
}
