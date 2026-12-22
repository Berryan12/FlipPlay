<?php

namespace App\Http\Requests;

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
        ];
    }

    public function messages(): array
    {
        return [
            'title.unique' => 'A media item with this title already exists in this category.',
        ];
    }
}
