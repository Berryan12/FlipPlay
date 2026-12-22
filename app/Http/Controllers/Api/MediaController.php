<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Database\QueryException;

try {
    // existing Media::create(...) / save logic
} catch (QueryException $e) {
    if (in_array($e->errorInfo[1] ?? null, [1062], true) || str_contains($e->getMessage(), '23505')) {
        return response()->json([
            'message' => 'A media item with this title already exists in this category.',
            'errors' => [
                'title' => ['A media item with this title already exists in this category.'],
            ],
        ], 422);
    }

    throw $e;
}

class MediaController extends Controller
{
    public function index(Request $request)
    {
        $media = Media::query()
            ->search($request->string('search')->toString())
            ->category($request->string('category')->toString())
            ->withCount('users')
            ->latest()
            ->paginate(12)
            ->withQueryString();

        return MediaResource::collection($media);
    }

    public function store(StoreMediaRequest $request)
    {
        $data = $request->validated();
        $upload = $data['file_path'] ?? null;
        unset($data['file_path']);

        if ($upload) {
            $data['file_path'] = $upload->store('media-covers', 'public');
        }

        $media = Media::create($data);

        return (new MediaResource($media->load('users')))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Media $media)
    {
        return new MediaResource($media->load('users'));
    }

    public function update(UpdateMediaRequest $request, Media $media)
    {
        $data = $request->validated();
        $upload = $data['file_path'] ?? null;
        unset($data['file_path']);

        if ($upload) {
            if ($media->file_path) {
                Storage::disk('public')->delete($media->file_path);
            }
            $data['file_path'] = $upload->store('media-covers', 'public');
        }

        $media->update($data);

        return new MediaResource($media->fresh()->load('users'));
    }

    public function destroy(Media $media)
    {
        if ($media->file_path) {
            Storage::disk('public')->delete($media->file_path);
        }

        $media->delete();

        return response()->json(['message' => 'Media deleted successfully.']);
    }
}
