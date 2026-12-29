<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\QuizController;
use App\Http\Controllers\Api\UserCollectionController;
use Illuminate\Support\Facades\Route;

// Public endpoints: catalog browsing and account creation/sign-in.
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);
Route::get('/media', [MediaController::class, 'index']);
Route::get('/media/{media}', [MediaController::class, 'show']);

// Any authenticated account can inspect itself, sign out, and manage its own collection.
Route::middleware('auth.jwt')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::post('/quiz/questions', [QuizController::class, 'question']);
    Route::post('/quiz/questions/{question}/answer', [QuizController::class, 'answer'])->whereNumber('question');
    Route::get('/quiz/score', [QuizController::class, 'score']);

    Route::get('/users/{user}/collection', [UserCollectionController::class, 'index']);
    Route::post('/users/{user}/collection/{media}', [UserCollectionController::class, 'store']);
    Route::delete('/users/{user}/collection/{media}', [UserCollectionController::class, 'destroy']);

    // Keep Module 4 media mutation URLs, now protected by JWT + creator role.
    Route::middleware('role:creator')->group(function () {
        Route::post('/media', [MediaController::class, 'store']);
        Route::patch('/media/{media}', [MediaController::class, 'update']);
        Route::put('/media/{media}', [MediaController::class, 'update']);
        Route::delete('/media/{media}', [MediaController::class, 'destroy']);
    });

    // Creator Studio: only accounts with the creator role can publish/edit/delete catalog items.
    Route::prefix('creator')->middleware('role:creator')->group(function () {
        Route::post('/media', [MediaController::class, 'store']);
        Route::patch('/media/{media}', [MediaController::class, 'update']);
        Route::put('/media/{media}', [MediaController::class, 'update']);
        Route::delete('/media/{media}', [MediaController::class, 'destroy']);
    });
});
