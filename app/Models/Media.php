<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Media extends Model
{
    use HasFactory;

    protected $fillable = [
        'title', 'category', 'genres', 'image', 'file_path', 'score',
        'year', 'status', 'origin', 'url', 'source',
    ];

    protected function casts(): array
    {
        return ['genres' => 'array', 'score' => 'decimal:1', 'year' => 'integer'];
    }

    protected function title(): Attribute
    {
        return Attribute::make(set: fn (string $value) => trim($value));
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    public function scopeSearch(Builder $query, ?string $keyword): Builder
    {
        return $query->when($keyword, fn (Builder $q) =>
            $q->where('title', 'like', '%'.trim($keyword).'%')
        );
    }

    public function scopeCategory(Builder $query, ?string $category): Builder
    {
        return $query->when($category && $category !== 'All', fn (Builder $q) =>
            $q->where('category', $category)
        );
    }

    public function scopeMatchingTitle(Builder $query, string $title): Builder
    {
        return $query->whereRaw('LOWER(TRIM(title)) = LOWER(?)', [trim($title)]);
    }
}
