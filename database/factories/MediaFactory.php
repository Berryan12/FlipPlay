<?php

namespace Database\Factories;

use App\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Media> */
class MediaFactory extends Factory
{
    protected $model = Media::class;

    public function definition(): array
    {
        return [
            'title' => fake()->unique()->sentence(3),
            'category' => fake()->randomElement(['Anime', 'Manga', 'Light Novel', 'J-Drama', 'Movie']),
            'genres' => [fake()->word(), fake()->word()],
            'image' => 'https://placehold.co/400x560?text=Media',
            'score' => fake()->randomFloat(1, 5, 10),
            'year' => fake()->numberBetween(1990, 2026),
            'status' => 'Finished',
            'origin' => 'Japan',
            'url' => 'https://example.com',
            'source' => 'Factory',
        ];
    }
}
