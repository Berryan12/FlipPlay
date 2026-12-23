<?php

namespace App\Http\Requests;

use App\Models\Media;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => [
                'required',
                'string',
                'max:180',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (!\is_string($value)) {
                        return;
                    }

                    if (Media::query()->matchingTitle($value)->exists()) {
                        $fail('A media item with this title already exists.');
                    }
                },
            ],
            'category' => ['required', Rule::in(['Anime', 'Manga', 'Light Novel', 'J-Drama', 'Movie'])],
            'genres' => ['required', 'array', 'min:1'],
            'genres.*' => ['string', 'max:60'],
            'image' => ['nullable', 'url', 'max:2048'],
            'file_path' => ['sometimes', 'nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'score' => ['nullable', 'numeric', 'between:0,10'],
            'year' => ['nullable', 'integer', 'between:1900,2100'],
            'status' => ['nullable', 'string', 'max:80'],
            'origin' => ['nullable', 'string', 'max:80'],
            'url' => ['nullable', 'url', 'max:2048'],
            'source' => ['nullable', 'string', 'max:120'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Media title is required.',
            'category.in' => 'Choose a supported media category.',
            'genres.required' => 'At least one genre is required.',
        ];
    }
}
