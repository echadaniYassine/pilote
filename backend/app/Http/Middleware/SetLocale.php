<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

/**
 * Picks the response language from Accept-Language (en, fr, ar),
 * falling back to the signed-in user's saved locale, then the app default.
 */
class SetLocale
{
    public const SUPPORTED = ['en', 'fr', 'ar'];

    public function handle(Request $request, Closure $next): Response
    {
        $locale = null;

        if ($request->headers->has('Accept-Language')) {
            $preferred = $request->getPreferredLanguage(self::SUPPORTED);
            $locale = $preferred ? substr($preferred, 0, 2) : null;
        }

        if (! $locale && $request->user()?->locale) {
            $locale = $request->user()->locale;
        }

        if ($locale && in_array($locale, self::SUPPORTED, true)) {
            App::setLocale($locale);
        }

        $response = $next($request);
        $response->headers->set('Content-Language', App::getLocale());

        return $response;
    }
}
