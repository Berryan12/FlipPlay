<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('title', 180)->unique();
            $table->string('category', 40)->index();
            $table->json('genres');
            $table->string('image', 2048)->nullable();
            $table->decimal('score', 3, 1)->nullable();
            $table->unsignedSmallInteger('year')->nullable();
            $table->string('status', 80)->nullable();
            $table->string('origin', 80)->nullable();
            $table->string('url', 2048)->nullable();
            $table->string('source', 120)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
