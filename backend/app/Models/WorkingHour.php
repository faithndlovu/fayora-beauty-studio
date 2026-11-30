<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkingHour extends Model
{
    public const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    protected $fillable = ['stylist_id', 'day_of_week', 'opens_at', 'closes_at', 'is_closed'];

    protected function casts(): array
    {
        return [
            'day_of_week' => 'integer',
            'is_closed' => 'boolean',
        ];
    }

    public function stylist(): BelongsTo
    {
        return $this->belongsTo(Stylist::class);
    }

    /** "09:00" style time without seconds. */
    public static function hm(?string $time): ?string
    {
        return $time ? substr($time, 0, 5) : null;
    }

    public function toPublicArray(): array
    {
        return [
            'day_of_week' => $this->day_of_week,
            'day' => self::DAYS[$this->day_of_week],
            'opens_at' => self::hm($this->opens_at),
            'closes_at' => self::hm($this->closes_at),
            'is_closed' => $this->is_closed,
        ];
    }
}
