<?php

namespace Tests\Feature;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Uploaded images must load even without the `storage:link` symlink
 * (e.g. on Railway), because Laravel serves the public disk itself.
 */
class StorageServingTest extends TestCase
{
    use \Illuminate\Foundation\Testing\RefreshDatabase;

    public function test_public_uploads_are_served_by_laravel(): void
    {
        Storage::fake('public');
        $path = UploadedFile::fake()->image('look.jpg', 40, 50)->store('gallery', 'public');

        $this->get('/storage/'.$path)->assertOk();
        $this->get('/storage/gallery/missing.jpg')->assertNotFound();
    }

    public function test_image_urls_are_absolute_even_without_app_url(): void
    {
        config(['filesystems.disks.public.url' => '/storage']); // as when APP_URL is empty
        $image = \App\Models\GalleryImage::forceCreate(['title' => 'Look', 'image_path' => 'gallery/look.jpg']);

        // Behind Railway's HTTPS proxy
        $this->withHeaders(['X-Forwarded-Proto' => 'https', 'X-Forwarded-Host' => 'api.example.com'])
            ->getJson('/api/gallery')
            ->assertOk()
            ->assertJsonPath('0.image_url', 'https://api.example.com/storage/gallery/look.jpg');

        config(['filesystems.disks.public.url' => 'api.example.com/storage']); // APP_URL without https://
        $this->assertSame('https://api.example.com/storage/gallery/look.jpg', $image->fresh()->image_url);
    }

    public function test_storage_route_blocks_traversal_and_unsigned_uploads(): void
    {
        Storage::fake('public');

        $this->get('/storage/../.env')->assertNotFound();
        $this->put('/storage/gallery/evil.php', ['x' => 'y'])->assertForbidden();
        $this->put('/storage/gallery/evil.php?upload=1', ['x' => 'y'])->assertForbidden();
        Storage::disk('public')->assertMissing('gallery/evil.php');
    }
}
