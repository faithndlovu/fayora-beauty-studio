<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class GalleryImage extends Model
{
    protected $fillable = ['category_id', 'title', 'caption', 'image_path', 'before_image_path', 'is_featured', 'sort_order'];

    protected $appends = ['image_url', 'before_image_url'];

    protected function casts(): array
    {
        return [
            'is_featured' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function getImageUrlAttribute(): string
    {
        return Storage::disk('public')->url($this->image_path);
    }

    public function getBeforeImageUrlAttribute(): ?string
    {
        return $this->before_image_path ? Storage::disk('public')->url($this->before_image_path) : null;
    }
}
