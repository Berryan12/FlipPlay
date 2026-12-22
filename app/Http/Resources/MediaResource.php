<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'category' => $this->category,
            'genres' => $this->genres,
            'image' => $this->file_path
                ? Storage::disk('public')->url($this->file_path)
                : $this->image,
            'file_path' => $this->file_path,
            'file_url' => $this->file_path ? Storage::disk('public')->url($this->file_path) : null,
            'score' => $this->score,
            'year' => $this->year,
            'status' => $this->status,
            'origin' => $this->origin,
            'url' => $this->url,
            'source' => $this->source,
            'users' => UserSummaryResource::collection($this->whenLoaded('users')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
