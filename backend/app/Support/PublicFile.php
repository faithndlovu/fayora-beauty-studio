<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;

class PublicFile
{
    /**
     * Absolute URL for a file on the public disk.
     *
     * The React site runs on a different domain, so a relative "/storage/..."
     * link would point at the frontend and break. If APP_URL is missing or has
     * no scheme, fall back to the current request's host (https behind Railway's
     * trusted proxy) or add https://.
     */
    public static function url(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        $url = Storage::disk('public')->url($path);

        if (preg_match('#^https?://#i', $url)) {
            return $url;
        }
        if (str_starts_with($url, '/')) {
            return url($url);
        }

        return 'https://'.$url; // APP_URL was set without a scheme
    }
}
