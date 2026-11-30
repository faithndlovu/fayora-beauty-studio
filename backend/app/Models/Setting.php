<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Setting extends Model
{
    protected $fillable = ['key', 'value'];

    /** Business details that can be edited from the dashboard, with defaults. */
    public const DEFAULTS = [
        'salon_name' => 'FAYORA Beauty Studio',
        'tagline' => 'Hair, beauty & wellness, crafted with love.',
        'about' => '',
        'address' => '',
        'city' => '',
        'phone' => '',
        'whatsapp' => '',
        'email' => '',
        'map_query' => '',
        'instagram' => '',
        'facebook' => '',
        'tiktok' => '',
        'booking_notice' => '',
    ];

    private static ?array $cache = null;

    public static function get(string $key, ?string $default = null): ?string
    {
        $all = static::allValues();

        return ($all[$key] ?? '') !== '' ? $all[$key] : $default;
    }

    public static function allValues(): array
    {
        if (static::$cache === null) {
            static::$cache = array_merge(static::DEFAULTS, static::query()->pluck('value', 'key')->all());
        }

        return static::$cache;
    }

    public static function setMany(array $values): void
    {
        foreach ($values as $key => $value) {
            if (array_key_exists($key, static::DEFAULTS)) {
                static::updateOrCreate(['key' => $key], ['value' => $value ?? '']);
            }
        }
        static::$cache = null;
    }

    public static function flushCache(): void
    {
        static::$cache = null;
    }
}
