<?php

namespace App\Services;

use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Support\Str;
use RuntimeException;

class JwtService
{
    private function secret(): string
    {
        $key = (string) (config('jwt.secret') ?: config('app.key'));
        if ($key === '') {
            throw new RuntimeException('APP_KEY is not configured. Run php artisan key:generate.');
        }

        return str_starts_with($key, 'base64:') ? (string) base64_decode(substr($key, 7)) : $key;
    }

    private function encode(array $data): string
    {
        return rtrim(strtr(base64_encode(json_encode($data, JSON_THROW_ON_ERROR)), '+/', '-_'), '=');
    }

    private function decode(string $value): array
    {
        $decoded = base64_decode(strtr($value, '-_', '+/'));
        $data = json_decode($decoded ?: '', true);

        if (!is_array($data)) {
            throw new RuntimeException('Malformed JWT.');
        }

        return $data;
    }

    public function issue(User $user): string
    {
        $now = time();
        $jti = (string) Str::uuid();
        $payload = [
            'iss' => config('app.url'),
            'sub' => $user->id,
            'jti' => $jti,
            'iat' => $now,
            'exp' => $now + 60 * 60 * 24,
        ];

        $header = $this->encode(['typ' => 'JWT', 'alg' => 'HS256']);
        $body = $this->encode($payload);
        $signature = hash_hmac('sha256', $header.'.'.$body, $this->secret(), true);
        $jwt = $header.'.'.$body.'.'.rtrim(strtr(base64_encode($signature), '+/', '-_'), '=');

        ApiToken::create([
            'user_id' => $user->id,
            'jti_hash' => hash('sha256', $jti),
            'expires_at' => now()->addDay(),
        ]);

        return $jwt;
    }

    public function authenticate(string $jwt): User
    {
        $parts = explode('.', $jwt);
        if (count($parts) !== 3) {
            throw new RuntimeException('Invalid token format.');
        }

        [$header, $body, $signature] = $parts;
        $headerData = $this->decode($header);
        if (($headerData['alg'] ?? null) !== 'HS256') {
            throw new RuntimeException('Unsupported token algorithm.');
        }

        $expected = rtrim(strtr(base64_encode(
            hash_hmac('sha256', $header.'.'.$body, $this->secret(), true)
        ), '+/', '-_'), '=');

        if (!hash_equals($expected, $signature)) {
            throw new RuntimeException('Invalid token signature.');
        }

        $payload = $this->decode($body);
        if (!isset($payload['sub'], $payload['jti'], $payload['exp']) || (int) $payload['exp'] <= time()) {
            throw new RuntimeException('Token has expired or is incomplete.');
        }

        $record = ApiToken::where('jti_hash', hash('sha256', (string) $payload['jti']))
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->first();

        if (!$record || (int) $record->user_id !== (int) $payload['sub']) {
            throw new RuntimeException('Token has been revoked or is unknown.');
        }

        return $record->user;
    }

    public function revoke(string $jwt): void
    {
        $parts = explode('.', $jwt);
        if (count($parts) !== 3) {
            return;
        }

        try {
            $payload = $this->decode($parts[1]);
            if (isset($payload['jti'])) {
                ApiToken::where('jti_hash', hash('sha256', (string) $payload['jti']))
                    ->whereNull('revoked_at')
                    ->update(['revoked_at' => now()]);
            }
        } catch (\Throwable) {
            // Invalid tokens cannot identify a stored token to revoke.
        }
    }
}
