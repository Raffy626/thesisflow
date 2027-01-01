<?php

namespace Tests\Feature;

use App\Enums\ThesisStatus;
use App\Enums\UserRole;
use App\Models\DefenseSchedule;
use App\Models\ThesisProject;
use App\Models\ThesisRevision;
use App\Models\User;
use App\Services\DefenseSchedulerService;
use App\Services\RevisionDiffService;
use App\Services\TopicSimilarityService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use InvalidArgumentException;
use Tests\TestCase;

class ThesisFlowWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_tfidf_similarity_engine_flags_duplicate_topics_and_passes_novel_topics(): void
    {
        $this->seed(DatabaseSeeder::class);

        $service = app(TopicSimilarityService::class);

        // Near-duplicate of Jonathan Kurniawan's 2025 IndoBERT Lecturer Evaluation thesis
        $duplicateCheck = $service->analyze(
            'Fine-Tuning Model IndoBERT untuk Klasifikasi Sentimen Evaluasi Dosen dan Layanan Akademik',
            'Penelitian ini melakukan fine-tuning transformer IndoBERT untuk mengklasifikasikan sentimen umpan balik mahasiswa terhadap evaluasi dosen dan layanan akademik kampus.',
            ['IndoBERT', 'Sentiment Analysis', 'Evaluasi Dosen']
        );

        $this->assertGreaterThanOrEqual(55.0, $duplicateCheck['highest_score']);
        $this->assertContains($duplicateCheck['risk_level'], ['high', 'moderate']);
        $this->assertNotEmpty($duplicateCheck['matches']);

        // Novel topic unrelated to existing corpus
        $novelCheck = $service->analyze(
            'Kompilasi Just-In-Time Bytecode WebAssembly pada Kernel Linux Menggunakan Extended BPF Verifier',
            'Merancang mekanisme verifikasi memori statis pada runtime kernel eBPF menggunakan analisis abstrak lintasan register.',
            ['eBPF', 'Linux Kernel', 'JIT Compiler']
        );

        $this->assertLessThan(35.0, $novelCheck['highest_score']);
        $this->assertSame('low', $novelCheck['risk_level']);
    }

    public function test_state_machine_blocks_illegal_lifecycle_transitions(): void
    {
        $student = User::factory()->create(['role' => UserRole::STUDENT]);

        $thesis = ThesisProject::query()->create([
            'student_id' => $student->id,
            'title' => 'Sistem Terdistribusi Konsensus Raft pada Edge IoT Gateway',
            'abstract' => 'Evaluasi toleransi partisi jaringan protokol konsensus Raft pada klaster perangkat edge.',
            'research_field' => 'Software Engineering & Cloud',
            'status' => ThesisStatus::TOPIC_PROPOSED,
        ]);

        $this->expectException(InvalidArgumentException::class);

        // Cannot jump straight from TOPIC_PROPOSED to COMPLETED
        $thesis->transitionTo(ThesisStatus::COMPLETED, $student);
    }

    public function test_lcs_revision_diff_service_tracks_added_and_removed_lines(): void
    {
        $diffService = app(RevisionDiffService::class);

        $v1 = "BAB 2 TINJAUAN PUSTAKA\nEvaluasi menggunakan kuesioner subjektif.\nReferensi dasar 2024.";
        $v2 = "BAB 2 TINJAUAN PUSTAKA\nEvaluasi menggunakan metrik kuantitatif RAGAS.\nTambahan analisis Knowledge Graph.\nReferensi dasar 2024.";

        $diff = $diffService->diff($v1, $v2);

        $this->assertSame(2, $diff['unchanged_count']);
        $this->assertSame(1, $diff['removed_count']);
        $this->assertSame(2, $diff['added_count']);
    }

    public function test_constraint_satisfaction_auto_scheduler_assigns_conflict_free_defenses(): void
    {
        $this->seed(DatabaseSeeder::class);

        $coordinator = User::query()->where('role', UserRole::COORDINATOR->value)->firstOrFail();
        $scheduler = app(DefenseSchedulerService::class);

        $result = $scheduler->batchScheduleAllReady($coordinator);

        $this->assertSame(2, $result['scheduled_count']);
        $this->assertEmpty($result['failed']);

        $allSchedules = DefenseSchedule::query()->get();
        $this->assertGreaterThanOrEqual(3, $allSchedules->count());

        // Verify zero room conflicts and distinct supervisor/examiners on every schedule
        foreach ($allSchedules as $schedule) {
            $panelIds = [
                (int) $schedule->supervisor_id,
                (int) $schedule->examiner_1_id,
                (int) $schedule->examiner_2_id,
            ];
            $this->assertCount(3, array_unique($panelIds), 'Supervisor and both examiners must be 3 distinct lecturers.');

            $overlappingRoom = DefenseSchedule::query()
                ->where('id', '!=', $schedule->id)
                ->whereDate('scheduled_date', $schedule->scheduled_date->toDateString())
                ->where('room_id', $schedule->room_id)
                ->where('start_time', '<', $schedule->end_time)
                ->where('end_time', '>', $schedule->start_time)
                ->exists();

            $this->assertFalse($overlappingRoom, 'No two defenses may overlap in the same room and time slot.');
        }
    }

    public function test_end_to_end_multi_role_http_workflow(): void
    {
        $this->seed(DatabaseSeeder::class);

        // 1. 1-Click Demo Login as Student (Raffy)
        $loginResponse = $this->post('/auth/demo-login', ['role' => 'student']);
        $loginResponse->assertRedirect('/dashboard');
        $this->assertAuthenticated();

        $student = User::query()->where('email', 'raffy.pasha@thesisflow.ac.id')->firstOrFail();
        $thesis = ThesisProject::query()->where('student_id', $student->id)->firstOrFail();

        // 2. Student submits Chapter 3 v2 revision
        $this->actingAs($student)
            ->post("/thesis/{$thesis->id}/revisions", [
                'chapter_number' => 3,
                'content_text' => "BAB 3 METODOLOGI v2\nMenambahkan evaluasi metrik Faithfulness RAGAS dan Neo4j Graph Retriever.",
                'student_notes' => 'Perbaikan arsitektur retriever Bab 3.',
            ])
            ->assertRedirect();

        $latestRevision = ThesisRevision::query()
            ->where('thesis_project_id', $thesis->id)
            ->where('chapter_number', 3)
            ->orderByDesc('version_number')
            ->firstOrFail();

        $this->assertSame(2, $latestRevision->version_number);

        // 3. Supervisor approves revision and marks student READY_FOR_DEFENSE
        $lecturer = User::query()->findOrFail($thesis->supervisor_id);
        $this->actingAs($lecturer)
            ->post("/revisions/{$latestRevision->id}/review", [
                'decision' => 'approved',
                'lecturer_feedback' => 'Metodologi sangat matang, siap maju sidang skripsi.',
                'mark_ready_for_defense' => true,
            ])
            ->assertRedirect();

        $thesis->refresh();
        $this->assertSame(ThesisStatus::READY_FOR_DEFENSE, $thesis->status);

        // 4. Coordinator runs single auto-schedule on Raffy's thesis
        $coordinator = User::query()->where('role', UserRole::COORDINATOR->value)->firstOrFail();
        $this->actingAs($coordinator)
            ->post("/coordinator/thesis/{$thesis->id}/auto-schedule")
            ->assertRedirect();

        $thesis->refresh();
        $this->assertSame(ThesisStatus::DEFENSE_SCHEDULED, $thesis->status);
        $this->assertNotNull($thesis->defenseSchedule);
    }
}
