<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MediaApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_media_crud_and_validation(): void
    {
        $payload = [
            'title' => 'Test Anime',
            'category' => 'Anime',
            'genres' => ['Action', 'Drama'],
            'year' => 2026,
            'url' => 'https://example.com/test',
        ];

        $this->postJson('/api/media', $payload)->assertCreated()->assertJsonPath('data.title', 'Test Anime');
        $media = Media::where('title', 'Test Anime')->firstOrFail();

        $this->getJson('/api/media')->assertOk()->assertJsonFragment(['title' => 'Test Anime']);
        $this->getJson('/api/media/'.$media->id)->assertOk();
        $this->patchJson('/api/media/'.$media->id, ['status' => 'Completed'])->assertOk()->assertJsonPath('data.status', 'Completed');
        $this->deleteJson('/api/media/'.$media->id)->assertOk();

        $this->postJson('/api/media', ['category' => 'Anime', 'genres' => ['Action']])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);
    }

    public function test_media_titles_are_unique_ignoring_case_and_surrounding_whitespace(): void
    {
        $creator = User::factory()->create();
        $creator->forceFill(['role' => 'creator'])->save();
        $token = app(\App\Services\JwtService::class)->issue($creator);
        $payload = [
            'title' => 'Test Anime',
            'category' => 'Anime',
            'genres' => ['Action'],
        ];

        $this->withToken($token)
            ->postJson('/api/creator/media', $payload)
            ->assertCreated();

        $media = Media::where('title', 'Test Anime')->firstOrFail();

        $this->withToken($token)
            ->postJson('/api/creator/media', [...$payload, 'title' => ' test anime '])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title'])
            ->assertJsonPath('errors.title.0', 'A media item with this title already exists.');

        $this->withToken($token)
            ->postJson('/api/creator/media', [...$payload, 'category' => 'Manga'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);

        $this->withToken($token)
            ->patchJson("/api/creator/media/{$media->getKey()}", ['title' => ' test anime '])
            ->assertOk();

        $otherMedia = Media::factory()->create(['title' => 'Another Anime', 'category' => 'Anime']);
        $this->withToken($token)
            ->patchJson("/api/creator/media/{$otherMedia->getKey()}", ['title' => 'TEST ANIME'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);
    }

    public function test_collection_attach_and_duplicate_conflict(): void
    {
        $user = User::factory()->create();
        $media = Media::factory()->create();

        $this->postJson("/api/users/{$user->id}/collection/{$media->id}")->assertCreated();
        $this->postJson("/api/users/{$user->id}/collection/{$media->id}")->assertStatus(409);
        $this->getJson("/api/users/{$user->id}/collection")->assertOk();
        $this->deleteJson("/api/users/{$user->id}/collection/{$media->id}")->assertOk();
    }
}
