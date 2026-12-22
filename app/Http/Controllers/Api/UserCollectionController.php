<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UserCollectionController extends Controller
{
    private function ensureOwnCollection(Request $request, User $user): void
    {
        abort_unless(
            $request->user()->id === $user->id || $request->user()->role === 'creator',
            403,
            'You can only manage your own collection.'
        );
    }

    public function index(Request $request, User $user)
    {
        $this->ensureOwnCollection($request, $user);

        return new UserResource($user->load('mediaCollection'));
    }

    public function store(Request $request, User $user, Media $media)
    {
        $this->ensureOwnCollection($request, $user);

        try {
            DB::transaction(function () use ($user, $media) {
                $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);

                if ($lockedUser->mediaCollection()->whereKey($media->id)->exists()) {
                    abort(409, 'This media is already in the user collection.');
                }

                $lockedUser->mediaCollection()->attach($media->id);
            });
        } catch (QueryException $exception) {
            if (str_contains($exception->getMessage(), 'Duplicate')) {
                return response()->json(['message' => 'This media is already in the user collection.'], 409);
            }
            throw $exception;
        }

        return response()->json([
            'message' => 'Media added to collection.',
            'data' => new UserResource($user->fresh()->load('mediaCollection')),
        ], 201);
    }

    public function destroy(Request $request, User $user, Media $media)
    {
        $this->ensureOwnCollection($request, $user);
        $deleted = $user->mediaCollection()->detach($media->id);

        if ($deleted === 0) {
            return response()->json(['message' => 'Media is not in this collection.'], 404);
        }

        return response()->json(['message' => 'Media removed from collection.']);
    }
}
