<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Module5AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_a_user_role_and_returns_jwt(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'creator',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.role', 'user')
            ->assertJsonStructure(['access_token', 'token_type', 'user']);
    }

    public function test_creator_routes_require_authentication_and_creator_role(): void
    {
        $this->postJson('/api/creator/media', [])->assertUnauthorized();

        $user = User::factory()->create();
        $token = app(\App\Services\JwtService::class)->issue($user);

        $this->withToken($token)->postJson('/api/creator/media', [])->assertForbidden();
    }

    public function test_creator_can_access_creator_route_after_authentication(): void
    {
        $creator = User::factory()->create();
        $creator->forceFill(['role' => 'creator'])->save();
        $token = app(\App\Services\JwtService::class)->issue($creator);

        $this->withToken($token)->postJson('/api/creator/media', [
            'title' => 'Module Five Test',
            'category' => 'Anime',
            'genres' => ['Drama'],
        ])->assertCreated();
    }

    public function test_logout_revokes_the_token(): void
    {
        $user = User::factory()->create();
        $token = app(\App\Services\JwtService::class)->issue($user);

        $this->withToken($token)->postJson('/api/logout')->assertOk();
        $this->withToken($token)->getJson('/api/me')->assertUnauthorized();
    }
}
