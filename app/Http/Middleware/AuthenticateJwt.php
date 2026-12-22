<?php

namespace App\Http\Middleware;

use App\Services\JwtService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

class AuthenticateJwt
{
    public function handle(Request $request, Closure $next): Response
    {
        $header = (string) $request->header('Authorization', '');
        if (!preg_match('/^Bearer\s+(.+)$/i', $header, $matches)) {
            return response()->json(['message' => 'A Bearer token is required.'], 401);
        }

        try {
            $user = app(JwtService::class)->authenticate(trim($matches[1]));
            auth()->setUser($user);
            $request->setUserResolver(fn () => $user);
            $request->attributes->set('jwt_token', trim($matches[1]));
        } catch (Throwable $exception) {
            return response()->json([
                'message' => 'Unauthenticated.',
                'error' => config('app.debug') ? $exception->getMessage() : 'Invalid or expired token.',
            ], 401);
        }

        return $next($request);
    }
}
