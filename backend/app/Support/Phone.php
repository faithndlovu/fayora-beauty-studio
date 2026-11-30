<?php

namespace App\Support;

class Phone
{
    /** Strips spaces, dashes and brackets: "077 123 4567" -> "0771234567", "+263 77..." -> "+26377...". */
    public static function normalize(?string $phone): string
    {
        $phone = trim((string) $phone);
        $plus = str_starts_with($phone, '+');
        $digits = preg_replace('/\D+/', '', $phone);

        return ($plus ? '+' : '').$digits;
    }

    /**
     * International digits for wa.me links. Local Zimbabwean numbers (0XX...)
     * get the 263 country code; numbers already in international format are kept.
     */
    public static function toWhatsApp(?string $phone): ?string
    {
        $n = ltrim(static::normalize($phone), '+');
        if ($n === '') {
            return null;
        }
        if (str_starts_with($n, '00')) {
            $n = substr($n, 2);
        } elseif (str_starts_with($n, '0')) {
            $n = '263'.substr($n, 1);
        }

        return strlen($n) >= 9 ? $n : null;
    }
}
