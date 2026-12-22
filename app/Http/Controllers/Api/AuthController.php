<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\JwtService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request, JwtService $jwt)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        // Public registration always creates a normal user. Role escalation is not accepted.
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'role' => 'user',
        ]);

        return response()->json([
            'message' => 'Account registered successfully.',
            'user' => new UserResource($user),
            'token_type' => 'Bearer',
            'access_token' => $jwt->issue($user),
            'expires_in' => 86400,
        ], 201);
    }

    public function login(Request $request, JwtService $jwt)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $data['email'])->first();

        if (!$user || !Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        return response()->json([
            'message' => 'Login successful.',
            'user' => new UserResource($user),
            'token_type' => 'Bearer',
            'access_token' => $jwt->issue($user),
            'expires_in' => 86400,
        ]);
    }

    public function logout(Request $request, JwtService $jwt)
    {
        $jwt->revoke((string) $request->attributes->get('jwt_token'));

        return response()->json(['message' => 'Logout successful. Token revoked.']);
    }

    public function me(Request $request)
    {
        return new UserResource($request->user());
    }
}
