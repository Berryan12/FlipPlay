<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Media;
use App\Models\QuizQuestion;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class QuizController extends Controller
{
    public function question(Request $request)
    {
        // Sinopsis yang membocorkan judulnya tidak dipakai.
        $correct = Media::whereNotNull('synopsis')->where('synopsis', '!=', '')->get()
            ->reject(fn (Media $m) => Str::contains($m->synopsis, $m->title, true))
            ->shuffle()->first();

        // Hindari judul kembar, mis. "Frieren" dan "Frieren: Beyond Journey's End".
        $others = $correct ? Media::whereKeyNot($correct->id)->get(['id', 'title'])
            ->reject(fn (Media $m) => Str::contains($m->title, $correct->title, true)
                || Str::contains($correct->title, $m->title, true))
            ->shuffle()->take(3) : collect();

        if ($others->count() < 3) {
            return response()->json(['message' => 'Katalog belum cukup untuk membuat soal.'], 422);
        }

        $question = QuizQuestion::create(['user_id' => $request->user()->id, 'media_id' => $correct->id]);

        return response()->json(['data' => [
            'id' => $question->id,
            'synopsis' => $correct->synopsis,
            'choices' => $others->push($correct)->shuffle()
                ->map(fn (Media $m) => ['id' => $m->id, 'title' => $m->title])->values(),
        ]], 201);
    }

    public function answer(Request $request, int $question)
    {
        // Soal milik pengguna lain dianggap tidak ada (404).
        $row = QuizQuestion::where('user_id', $request->user()->id)->findOrFail($question);
        $answer = (int) $request->validate(['media_id' => 'required|integer|exists:media,id'])['media_id'];
        $isCorrect = $answer === (int) $row->media_id;

        // Update bersyarat (atomik): dua request bersamaan hanya satu yang lolos.
        $updated = QuizQuestion::whereKey($row->id)->whereNull('is_correct')
            ->update(['answer_media_id' => $answer, 'is_correct' => $isCorrect]);

        if (!$updated) {
            return response()->json(['message' => 'Soal ini sudah dijawab.'], 409);
        }

        return response()->json(['data' => [
            'is_correct' => $isCorrect,
            'correct' => ['id' => $row->media->id, 'title' => $row->media->title],
        ]]);
    }

    public function score(Request $request)
    {
        return response()->json(['data' => [
            'score' => QuizQuestion::where('user_id', $request->user()->id)->where('is_correct', true)->count(),
        ]]);
    }
}
