<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    public function index(Request $request)
    {
        // Sinkronisasi Kitsu otomatis (maksimal sekali sehari), berjalan setelah
        // respons terkirim. Tidak perlu menjalankan perintah manual di Railway.
        if (! app()->runningUnitTests() && Cache::add('kitsu-sync', true, now()->addDay())) {
            dispatch(function () {
                set_time_limit(300);
                Artisan::call('kitsu:sync');
                Log::info(Artisan::output());
            })->afterResponse();
        }

        $media = Media::query()
            ->search($request->string('search')->toString())
            ->category($request->string('category')->toString())
            ->withCount('users')
            ->latest()
            ->paginate(min(max($request->integer('per_page', 12), 1), 100))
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
