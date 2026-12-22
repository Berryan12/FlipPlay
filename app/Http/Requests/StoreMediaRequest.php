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
        $category = $this->input('category');

        return [
            'title' => [
                'required',
                'string',
<<<<<<< HEAD
                'max:180',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (\is_string($value) && Media::query()->matchingTitle($value)->exists()) {
                        $fail('This media '.$attribute.' already exists.');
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
=======
                'max:255',
                Rule::unique('media', 'title')
                    ->where(fn ($query) => $query->where('category', $category)),
            ],
            'category' => ['required', 'string', 'max:100'],
            'score' => ['nullable', 'numeric'],
            'year' => ['nullable', 'integer'],
            'status' => ['nullable', 'string', 'max:100'],
            'origin' => ['nullable', 'string', 'max:100'],
            'url' => ['nullable', 'string', 'max:2048'],
            'source' => ['nullable', 'string', 'max:255'],
            'genres' => ['nullable', 'array'],
            'genres.*' => ['string', 'max:100'],
            'file_path' => ['nullable', 'file'],
>>>>>>> 1c767f9bf85aee1feb008b58b933a2b119583e8c
        ];
    }

    public function messages(): array
    {
        return [
<<<<<<< HEAD
            'title.required' => 'Media title is required.',
            'category.in' => 'Choose a supported media category.',
            'genres.required' => 'At least one genre is required.',
=======
            'title.unique' => 'A media item with this title already exists in this category.',
>>>>>>> 1c767f9bf85aee1feb008b58b933a2b119583e8c
        ];
    }
}
