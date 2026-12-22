<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserCollectionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $items = $user->media()->get();

        return response()->json([
            'data' => $items,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $this->resolveUser($request);

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $validated = $request->validate([
            'media_id' => ['required', 'integer', 'exists:media,id'],
        ]);

        $mediaId = (int) $validated['media_id'];

        $alreadyInCollection = $user->media()
            ->where('media.id', $mediaId)
            ->exists();

        if ($alreadyInCollection) {
            return response()->json([
                'message' => 'This media is already in your collection.',
                'errors' => [
                    'media_id' => ['This media is already in your collection.'],
                ],
            ], 409);
        }

        $user->media()->attach($mediaId);

        return response()->json([
            'message' => 'Media added to collection.',
            'media_id' => $mediaId,
        ], 201);
    }

    public function destroy(Request $request, int $mediaId): JsonResponse
    {
        $user = $this->resolveUser($request);

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $detached = $user->media()->detach($mediaId);

        if ($detached === 0) {
            return response()->json([
                'message' => 'Media not found in your collection.',
            ], 404);
        }

        return response()->json([
            'message' => 'Media removed from collection.',
        ]);
    }

    private function resolveUser(Request $request)
    {
        return $request->attributes->get('auth_user') ?? $request->user();
    }
}
