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
                    if (!is_string($value)) {
                        return;
                    }

                    if (Media::query()->matchingTitle($value)->exists()) {
                        $fail('A media item with this title already exists.');
                    }
                },
            ],
            'category' => ['required', 'string', 'max:100', Rule::in(['Anime', 'Manga', 'Light Novel', 'J-Drama', 'Movie'])],
            'score' => ['nullable', 'numeric', 'between:0,10'],
            'year' => ['nullable', 'integer', 'between:1900,2100'],
            'status' => ['nullable', 'string', 'max:80'],
            'origin' => ['nullable', 'string', 'max:80'],
            'url' => ['nullable', 'string', 'max:2048'],
            'source' => ['nullable', 'string', 'max:255'],
            'genres' => ['required', 'array', 'min:1'],
            'genres.*' => ['string', 'max:60'],
            'file_path' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.unique' => 'A media item with this title already exists in this category.',
        ];
    }
}
