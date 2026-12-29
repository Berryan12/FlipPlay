<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('media', fn (Blueprint $table) => $table->text('synopsis')->nullable());

        Schema::create('quiz_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('media_id')->constrained('media')->cascadeOnDelete();
            $table->foreignId('answer_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->boolean('is_correct')->nullable(); // null = belum dijawab
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quiz_questions');
        Schema::table('media', fn (Blueprint $table) => $table->dropColumn('synopsis'));
    }
};
