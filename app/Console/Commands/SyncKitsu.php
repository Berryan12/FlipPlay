<?php

namespace App\Console\Commands;

use App\Models\Media;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Throwable;

// Ambil data katalog (poster, rating, tahun, status, link) dari Kitsu API.
// Jalankan: php artisan kitsu:sync
class SyncKitsu extends Command
{
    protected $signature = 'kitsu:sync';

    protected $description = 'Update anime, manga and light novel entries with data from the Kitsu API';

    private const BASE_URL = 'https://kitsu.io/api/edge';

    // Kata kunci khusus kalau judul di database berbeda dengan judul di Kitsu.
    private const QUERIES = [
        "Frieren: Beyond Journey's End" => ['Sousou no Frieren', 'Frieren'],
        'Frieren' => ['Sousou no Frieren', 'Frieren'],
        'Gurren Lagann' => ['Tengen Toppa Gurren Lagann', 'Gurren Lagann'],
        'Detective Conan' => ['Detective Conan', 'Meitantei Conan'],
        'Re:ZERO' => ['Re:Zero', 'Re Zero'],
        '86—EIGHTY-SIX' => ['86 Eighty Six', '86'],
        'Spice and Wolf' => ['Spice and Wolf', 'Ookami to Koushinryou'],
        'Classroom of the Elite' => ['Classroom of the Elite', 'Youkoso Jitsuryoku'],
    ];

    public function handle(): int
    {
        // Kitsu hanya menyediakan anime dan manga (light novel = manga subtype novel).
        // Semua anime, manga, dan light novel, apa pun sumber lamanya.
        $items = Media::whereIn('category', ['Anime', 'Manga', 'Light Novel'])->get();
        $failed = 0;

        foreach ($items as $media) {
            try {
                $result = $this->find($media);

                if (! $result) {
                    $failed++;
                    $this->warn("Not found: {$media->title} ({$media->category})");
                    continue;
                }

                $this->apply($media, $result);
                $matched = $result['attributes']['canonicalTitle'] ?? '?';
                $this->line("Synced: {$media->title} ({$media->category}) <- {$matched}");
            } catch (Throwable $error) {
                $failed++;
                $this->warn("Failed: {$media->title}: {$error->getMessage()}");
            }
        }

        $this->info(($items->count() - $failed)." of {$items->count()} titles synced from Kitsu.");

        return $failed ? self::FAILURE : self::SUCCESS;
    }

    private function find(Media $media): ?array
    {
        $type = $media->category === 'Anime' ? 'anime' : 'manga';
        $fallback = null;

        foreach (self::QUERIES[$media->title] ?? [$media->title] as $query) {
            $params = ['filter[text]' => $query, 'page[limit]' => 10];

            $results = collect(
                Http::withHeaders(['Accept' => 'application/vnd.api+json'])
                    ->timeout(20)
                    ->retry(2, 500)
                    ->get(self::BASE_URL."/{$type}", $params)
                    ->throw()
                    ->json('data', [])
            );

            // Pisahkan manga dan light novel supaya tidak tertukar.
            if ($type === 'manga') {
                $wantNovel = $media->category === 'Light Novel';
                $results = $results->filter(
                    fn ($row) => (($row['attributes']['subtype'] ?? '') === 'novel') === $wantNovel
                )->values();
            }

            // Utamakan judul yang sama persis (bukan sekuel atau spin-off).
            $wanted = [$this->normalize($media->title), $this->normalize($query)];
            $exact = $results->first(function ($row) use ($wanted) {
                $a = $row['attributes'];
                $titles = [$a['canonicalTitle'] ?? '', ...array_values($a['titles'] ?? [])];

                return collect($titles)->contains(
                    fn ($title) => in_array($this->normalize((string) $title), $wanted, true)
                );
            });

            if ($exact) {
                return $exact;
            }

            $fallback ??= $results->first();
        }

        return $fallback;
    }

    private function normalize(string $title): string
    {
        return preg_replace('/[^\p{L}\p{N}]+/u', '', mb_strtolower($title));
    }

    private function apply(Media $media, array $result): void
    {
        $a = $result['attributes'];
        $type = $result['type'];

        // Nilai yang kosong dari Kitsu tidak menimpa data lama.
        $media->update(array_filter([
            'image' => $a['posterImage']['medium'] ?? $a['posterImage']['original'] ?? null,
            // Kitsu memakai skala 0-100, FlipPlay memakai 0-10.
            'score' => isset($a['averageRating']) ? round($a['averageRating'] / 10, 1) : null,
            'year' => isset($a['startDate']) ? (int) substr($a['startDate'], 0, 4) : null,
            // Kitsu tidak punya status "Hiatus", jadi status itu dipertahankan.
            'status' => $media->status === 'Hiatus'
                ? null
                : ['finished' => 'Finished', 'current' => 'Ongoing'][$a['status'] ?? ''] ?? null,
            'source' => 'Kitsu',
            'url' => isset($a['slug']) ? "https://kitsu.io/{$type}/{$a['slug']}" : null,
        ], fn ($value) => $value !== null));
    }
}
