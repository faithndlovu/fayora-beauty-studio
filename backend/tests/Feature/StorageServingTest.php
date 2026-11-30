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
    public function test_public_uploads_are_served_by_laravel(): void
    {
        Storage::fake('public');
        $path = UploadedFile::fake()->image('look.jpg', 40, 50)->store('gallery', 'public');

        $this->get('/storage/'.$path)->assertOk();
        $this->get('/storage/gallery/missing.jpg')->assertNotFound();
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
