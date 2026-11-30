<?php

return [

    'default' => env('FILESYSTEM_DISK', 'local'),

    'disks' => [

        // Private files. Nothing in the app serves these over HTTP.
        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            'serve' => false,
            'throw' => false,
            'report' => false,
        ],

        /*
         * Uploaded gallery and stylist photos.
         *
         * 'serve' => true makes Laravel answer GET /storage/{path} itself, so
         * images work on hosts where the `php artisan storage:link` symlink
         * doesn't survive a deploy (Railway, containers). Locally, the symlink
         * still lets the web server send the files directly.
         *
         * On Railway, mount a volume at /app/storage/app/public so uploads
         * persist between deploys.
         */
        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => rtrim((string) env('APP_URL'), '/').'/storage',
            'visibility' => 'public',
            'serve' => true,
            'throw' => false,
            'report' => false,
        ],

    ],

    'links' => [
        public_path('storage') => storage_path('app/public'),
    ],

];
