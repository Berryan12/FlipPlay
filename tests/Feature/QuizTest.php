<?php

namespace Tests\Feature;

use App\Models\QuizQuestion;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuizTest extends TestCase
{
    use RefreshDatabase;

    private function token(string $email): array
    {
        $token = $this->postJson('/api/login', ['email' => $email, 'password' => 'password'])->json('access_token');

        return ['Authorization' => "Bearer $token"];
    }

    public function test_quiz_rules(): void
    {
        $this->seed(DatabaseSeeder::class);
        $a = $this->token('demo@flipplay.test');
        $b = $this->token('creator@flipplay.test');

        $q = $this->postJson('/api/quiz/questions', [], $a)->assertCreated()->json('data');
        $this->assertSame(['id', 'synopsis', 'choices'], array_keys($q));
        $this->assertCount(4, array_unique(array_column($q['choices'], 'title')));
        $this->postJson('/api/quiz/questions', [], $a)->assertCreated();

        $correct = QuizQuestion::find($q['id'])->media_id;
        $url = "/api/quiz/questions/{$q['id']}/answer";

        $this->postJson($url, ['media_id' => $correct], $b)->assertNotFound();
        $this->postJson($url, ['media_id' => 999999], $a)->assertUnprocessable();
        $this->postJson($url, ['media_id' => $correct], $a)->assertOk()->assertJsonPath('data.is_correct', true);
        $this->postJson($url, ['media_id' => $correct], $a)->assertConflict();
        $this->getJson('/api/quiz/score', $a)->assertJsonPath('data.score', 1);
        $this->getJson('/api/quiz/score', $b)->assertJsonPath('data.score', 0);
    }
}
