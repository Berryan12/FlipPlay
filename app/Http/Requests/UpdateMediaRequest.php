<?php

namespace App\Http\Requests;

use App\Models\Media;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $media = $this->route('media');
        $mediaId = $media?->id;

        return [
            'title' => [
                'sometimes',
                'required',
                'string',
                'max:180',
                function (string $attribute, mixed $value, Closure $fail) use ($mediaId): void {
                    if (!\is_string($value)) {
                        return;
                    }

                    $query = Media::query()->matchingTitle($value);
                    if ($mediaId) {
                        $query->where('id', '<>', $mediaId);
                    }

                    if ($query->exists()) {
                        $fail('A media item with this title already exists.');
                    }
                },
            ],
            'category' => ['sometimes', 'required', Rule::in(['Anime', 'Manga', 'Light Novel', 'J-Drama', 'Movie'])],
            'genres' => ['sometimes', 'required', 'array', 'min:1'],
            'genres.*' => ['string', 'max:60'],
            'image' => ['sometimes', 'nullable', 'url', 'max:2048'],
            'file_path' => ['sometimes', 'nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'score' => ['sometimes', 'nullable', 'numeric', 'between:0,10'],
            'year' => ['sometimes', 'nullable', 'integer', 'between:1900,2100'],
            'status' => ['sometimes', 'nullable', 'string', 'max:80'],
            'origin' => ['sometimes', 'nullable', 'string', 'max:80'],
            'url' => ['sometimes', 'nullable', 'url', 'max:2048'],
            'source' => ['sometimes', 'nullable', 'string', 'max:120'],
        ];
    }
}
