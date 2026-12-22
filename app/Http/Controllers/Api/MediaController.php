<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserCollectionController extends Controller
{
    public function index(Request $request, User $user): JsonResponse
    {
        return response()->json([
            'data' => $user->media()->get(),
        ]);
    }

    public function store(Request $request, User $user, Media $media): JsonResponse
    {
        $alreadyInCollection = $user->media()
            ->where('media.id', $media->id)
            ->exists();

        if ($alreadyInCollection) {
            return response()->json([
                'message' => 'This media is already in your collection.',
                'errors' => [
                    'media_id' => ['This media is already in your collection.'],
                ],
            ], 409);
        }

        $user->media()->attach($media->id);

        return response()->json([
            'message' => 'Media added to collection.',
            'media_id' => $media->id,
        ], 201);
    }

    public function destroy(Request $request, User $user, Media $media): JsonResponse
    {
        $detached = $user->media()->detach($media->id);

        if ($detached === 0) {
            return response()->json([
                'message' => 'Media not found in your collection.',
            ], 404);
        }

        return response()->json([
            'message' => 'Media removed from collection.',
        ]);
    }
}
