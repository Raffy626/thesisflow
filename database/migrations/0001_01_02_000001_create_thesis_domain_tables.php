<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('archived_theses', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('author_name');
            $table->string('author_nim');
            $table->unsignedSmallInteger('graduation_year')->index();
            $table->string('research_field')->index();
            $table->text('abstract');
            $table->json('keywords');
            $table->timestamps();
        });

        Schema::create('thesis_projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('supervisor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('title');
            $table->text('abstract');
            $table->string('research_field')->index();
            $table->json('keywords')->nullable();
            $table->string('status')->default('topic_proposed')->index();
            $table->unsignedTinyInteger('current_chapter')->default(1);
            $table->decimal('similarity_score', 5, 2)->default(0);
            $table->string('most_similar_archive_title')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('ready_for_defense_at')->nullable();
            $table->timestamps();
        });

        Schema::create('thesis_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('thesis_project_id')->constrained('thesis_projects')->cascadeOnDelete();
            $table->foreignId('submitted_by')->constrained('users')->cascadeOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedTinyInteger('chapter_number');
            $table->unsignedSmallInteger('version_number');
            $table->string('document_url')->nullable();
            $table->longText('content_text');
            $table->text('student_notes')->nullable();
            $table->string('review_status')->default('pending')->index(); // pending, approved, revision_needed
            $table->text('lecturer_feedback')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();

            $table->unique(['thesis_project_id', 'chapter_number', 'version_number'], 'thesis_chapter_version_unique');
        });

        Schema::create('guidance_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('thesis_project_id')->constrained('thesis_projects')->cascadeOnDelete();
            $table->date('meeting_date');
            $table->string('mode')->default('onsite'); // onsite, online
            $table->string('topic_discussed');
            $table->text('action_items');
            $table->boolean('is_verified')->default(false);
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
        });

        Schema::create('defense_rooms', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->string('campus');
            $table->unsignedSmallInteger('capacity')->default(15);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('lecturer_availabilities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lecturer_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedTinyInteger('day_of_week'); // 1=Mon .. 5=Fri
            $table->string('start_time', 5); // HH:MM
            $table->string('end_time', 5);   // HH:MM
            $table->timestamps();
        });

        Schema::create('defense_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('thesis_project_id')->unique()->constrained('thesis_projects')->cascadeOnDelete();
            $table->foreignId('room_id')->constrained('defense_rooms')->restrictOnDelete();
            $table->foreignId('supervisor_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('examiner_1_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('examiner_2_id')->constrained('users')->restrictOnDelete();
            $table->date('scheduled_date')->index();
            $table->string('start_time', 5);
            $table->string('end_time', 5);
            $table->string('status')->default('scheduled'); // scheduled, completed
            $table->decimal('final_score', 5, 2)->nullable();
            $table->string('grade_letter', 4)->nullable();
            $table->text('scheduler_notes')->nullable();
            $table->timestamps();
        });

        Schema::create('thesis_activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('thesis_project_id')->constrained('thesis_projects')->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action');
            $table->string('from_status')->nullable();
            $table->string('to_status')->nullable();
            $table->text('description');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('thesis_activity_logs');
        Schema::dropIfExists('defense_schedules');
        Schema::dropIfExists('lecturer_availabilities');
        Schema::dropIfExists('defense_rooms');
        Schema::dropIfExists('guidance_logs');
        Schema::dropIfExists('thesis_revisions');
        Schema::dropIfExists('thesis_projects');
        Schema::dropIfExists('archived_theses');
    }
};
