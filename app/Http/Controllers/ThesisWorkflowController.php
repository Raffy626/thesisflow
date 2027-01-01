<?php

namespace App\Http\Controllers;

use App\Enums\ThesisStatus;
use App\Models\DefenseSchedule;
use App\Models\GuidanceLog;
use App\Models\ThesisProject;
use App\Models\ThesisRevision;
use App\Models\User;
use App\Services\DefenseSchedulerService;
use App\Services\TopicSimilarityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use RuntimeException;

class ThesisWorkflowController extends Controller
{
    public function checkSimilarity(Request $request, TopicSimilarityService $similarityService): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'min:8', 'max:255'],
            'abstract' => ['nullable', 'string', 'max:3000'],
            'keywords' => ['nullable', 'array'],
            'keywords.*' => ['string', 'max:60'],
            'exclude_project_id' => ['nullable', 'integer'],
        ]);

        $result = $similarityService->analyze(
            $validated['title'],
            $validated['abstract'] ?? '',
            $validated['keywords'] ?? [],
            $validated['exclude_project_id'] ?? null
        );

        return response()->json($result);
    }

    public function proposeOrUpdateTopic(Request $request, TopicSimilarityService $similarityService): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->isStudent(), 403);

        $validated = $request->validate([
            'title' => ['required', 'string', 'min:12', 'max:255'],
            'abstract' => ['required', 'string', 'min:30', 'max:4000'],
            'research_field' => ['required', 'string', 'max:120'],
            'keywords_input' => ['nullable', 'string', 'max:300'],
        ]);

        $keywords = collect(explode(',', $validated['keywords_input'] ?? ''))
            ->map(fn (string $k) => trim($k))
            ->filter()
            ->values()
            ->all();

        $existing = ThesisProject::query()->where('student_id', $user->id)->first();
        $analysis = $similarityService->analyze(
            $validated['title'],
            $validated['abstract'],
            $keywords,
            $existing?->id
        );

        if ($existing) {
            $existing->update([
                'title' => $validated['title'],
                'abstract' => $validated['abstract'],
                'research_field' => $validated['research_field'],
                'keywords' => $keywords,
                'similarity_score' => $analysis['highest_score'],
                'most_similar_archive_title' => $analysis['most_similar_title'],
            ]);

            if ($existing->status === ThesisStatus::REVISION_REQUESTED && ! $existing->supervisor_id) {
                $existing->transitionTo(ThesisStatus::TOPIC_PROPOSED, $user, 'Mahasiswa memperbarui pengajuan proposal topik.');
            } else {
                $existing->activityLogs()->create([
                    'actor_id' => $user->id,
                    'action' => 'topic_updated',
                    'from_status' => $existing->status->value,
                    'to_status' => $existing->status->value,
                    'description' => sprintf('Metadata topik diperbarui (Skor Kemiripan: %.1f%%).', $analysis['highest_score']),
                ]);
            }
        } else {
            $project = ThesisProject::query()->create([
                'student_id' => $user->id,
                'title' => $validated['title'],
                'abstract' => $validated['abstract'],
                'research_field' => $validated['research_field'],
                'keywords' => $keywords,
                'status' => ThesisStatus::TOPIC_PROPOSED,
                'current_chapter' => 1,
                'similarity_score' => $analysis['highest_score'],
                'most_similar_archive_title' => $analysis['most_similar_title'],
            ]);

            $project->activityLogs()->create([
                'actor_id' => $user->id,
                'action' => 'topic_proposed',
                'from_status' => null,
                'to_status' => ThesisStatus::TOPIC_PROPOSED->value,
                'description' => sprintf('Proposal skripsi diajukan (Skor Kemiripan TF-IDF: %.1f%%).', $analysis['highest_score']),
            ]);
        }

        return back()->with('success', sprintf('Proposal berhasil disimpan. Skor kemiripan korpus: %.1f%%.', $analysis['highest_score']));
    }

    public function submitRevision(Request $request, ThesisProject $thesis): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->isStudent() && (int) $thesis->student_id === $user->id, 403);

        $validated = $request->validate([
            'chapter_number' => ['required', 'integer', 'min:1', 'max:5'],
            'document_url' => ['nullable', 'string', 'max:500'],
            'content_text' => ['required', 'string', 'min:30', 'max:15000'],
            'student_notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $chapter = (int) $validated['chapter_number'];
        $latestVersion = (int) ThesisRevision::query()
            ->where('thesis_project_id', $thesis->id)
            ->where('chapter_number', $chapter)
            ->max('version_number');

        $nextVersion = $latestVersion + 1;

        ThesisRevision::query()->create([
            'thesis_project_id' => $thesis->id,
            'submitted_by' => $user->id,
            'chapter_number' => $chapter,
            'version_number' => $nextVersion,
            'document_url' => ($validated['document_url'] ?? null) ?: sprintf('https://docs.campus.ac.id/thesis/%s/bab-%d-v%d.pdf', $user->identifier, $chapter, $nextVersion),
            'content_text' => $validated['content_text'],
            'student_notes' => $validated['student_notes'] ?? null,
            'review_status' => 'pending',
        ]);

        $thesis->current_chapter = max($thesis->current_chapter, $chapter);
        $thesis->save();

        if (in_array($thesis->status, [ThesisStatus::TOPIC_APPROVED, ThesisStatus::REVISION_REQUESTED], true)) {
            $thesis->transitionTo(
                ThesisStatus::IN_PROGRESS,
                $user,
                sprintf('Mahasiswa mengunggah draft Bab %d versi v%d.', $chapter, $nextVersion)
            );
        } else {
            $thesis->activityLogs()->create([
                'actor_id' => $user->id,
                'action' => 'revision_uploaded',
                'from_status' => $thesis->status->value,
                'to_status' => $thesis->status->value,
                'description' => sprintf('Draft Bab %d v%d diunggah untuk direview dosen.', $chapter, $nextVersion),
            ]);
        }

        return back()->with('success', sprintf('Draft Bab %d (v%d) berhasil dikirim ke Dosen Pembimbing.', $chapter, $nextVersion));
    }

    public function storeGuidanceLog(Request $request, ThesisProject $thesis): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->isStudent() && (int) $thesis->student_id === $user->id, 403);

        $validated = $request->validate([
            'meeting_date' => ['required', 'date'],
            'mode' => ['required', 'string', 'in:onsite,online'],
            'topic_discussed' => ['required', 'string', 'min:5', 'max:255'],
            'action_items' => ['required', 'string', 'min:8', 'max:1000'],
        ]);

        GuidanceLog::query()->create([
            'thesis_project_id' => $thesis->id,
            ...$validated,
            'is_verified' => false,
        ]);

        return back()->with('success', 'Catatan log bimbingan berhasil ditambahkan dan menunggu verifikasi dosen.');
    }

    public function reviewRevision(Request $request, ThesisRevision $revision): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $thesis = $revision->thesisProject;

        abort_unless(
            $user->isCoordinator() || ($user->isLecturer() && (int) $thesis->supervisor_id === $user->id),
            403
        );

        $validated = $request->validate([
            'decision' => ['required', 'string', 'in:approved,revision_needed'],
            'lecturer_feedback' => ['required', 'string', 'min:8', 'max:2000'],
            'mark_ready_for_defense' => ['nullable', 'boolean'],
        ]);

        $revision->update([
            'reviewed_by' => $user->id,
            'review_status' => $validated['decision'],
            'lecturer_feedback' => $validated['lecturer_feedback'],
            'reviewed_at' => now(),
        ]);

        if ($validated['decision'] === 'revision_needed') {
            $thesis->transitionTo(
                ThesisStatus::REVISION_REQUESTED,
                $user,
                sprintf('Revisi diminta pada Bab %d v%d: %s', $revision->chapter_number, $revision->version_number, $validated['lecturer_feedback'])
            );

            return back()->with('success', sprintf('Catatan revisi Bab %d v%d telah dikirim ke mahasiswa.', $revision->chapter_number, $revision->version_number));
        }

        if (! empty($validated['mark_ready_for_defense'])) {
            $thesis->current_chapter = 5;
            $thesis->save();
            $thesis->transitionTo(
                ThesisStatus::READY_FOR_DEFENSE,
                $user,
                sprintf('Bab %d v%d di-ACC dan mahasiswa dinyatakan SIAP SIDANG SKRIPSI.', $revision->chapter_number, $revision->version_number)
            );

            return back()->with('success', 'Draft disetujui dan mahasiswa resmi berstatus SIAP SIDANG SKRIPSI!');
        }

        $thesis->current_chapter = min(5, max($thesis->current_chapter, $revision->chapter_number + 1));
        $thesis->save();

        if ($thesis->status !== ThesisStatus::IN_PROGRESS && $thesis->status->canTransitionTo(ThesisStatus::IN_PROGRESS)) {
            $thesis->transitionTo(
                ThesisStatus::IN_PROGRESS,
                $user,
                sprintf('Bab %d v%d disetujui oleh Dosen Pembimbing.', $revision->chapter_number, $revision->version_number)
            );
        } else {
            $thesis->activityLogs()->create([
                'actor_id' => $user->id,
                'action' => 'chapter_approved',
                'from_status' => $thesis->status->value,
                'to_status' => $thesis->status->value,
                'description' => sprintf('Bab %d v%d di-ACC oleh %s.', $revision->chapter_number, $revision->version_number, $user->name),
            ]);
        }

        return back()->with('success', sprintf('Bab %d v%d berhasil di-ACC.', $revision->chapter_number, $revision->version_number));
    }

    public function verifyGuidanceLog(Request $request, GuidanceLog $guidanceLog): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $thesis = $guidanceLog->thesisProject;

        abort_unless(
            $user->isCoordinator() || ($user->isLecturer() && (int) $thesis->supervisor_id === $user->id),
            403
        );

        $guidanceLog->update([
            'is_verified' => true,
            'verified_at' => now(),
        ]);

        return back()->with('success', 'Log bimbingan mahasiswa berhasil diverifikasi.');
    }

    public function assignSupervisor(Request $request, ThesisProject $thesis): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->isCoordinator(), 403);

        $validated = $request->validate([
            'decision' => ['required', 'string', 'in:approve,request_revision'],
            'supervisor_id' => ['nullable', 'required_if:decision,approve', 'exists:users,id'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        if ($validated['decision'] === 'request_revision') {
            $thesis->transitionTo(
                ThesisStatus::REVISION_REQUESTED,
                $user,
                $validated['notes'] ?: 'Kaprodi meminta penajaman topik untuk menghindari kemiripan dengan skripsi alumni.'
            );

            return back()->with('success', 'Proposal dikembalikan ke mahasiswa untuk revisi topik/abstrak.');
        }

        /** @var User $supervisor */
        $supervisor = User::query()->findOrFail($validated['supervisor_id']);
        $activeLoad = ThesisProject::query()
            ->where('supervisor_id', $supervisor->id)
            ->where('status', '!=', ThesisStatus::COMPLETED->value)
            ->where('id', '!=', $thesis->id)
            ->count();

        if ($activeLoad >= $supervisor->max_supervisees) {
            return back()->with('error', sprintf('Kuota bimbingan %s sudah penuh (%d/%d).', $supervisor->name, $activeLoad, $supervisor->max_supervisees));
        }

        $thesis->supervisor_id = $supervisor->id;
        $thesis->save();

        $nextStatus = $thesis->status === ThesisStatus::TOPIC_PROPOSED
            ? ThesisStatus::TOPIC_APPROVED
            : $thesis->status;

        $thesis->transitionTo(
            $nextStatus,
            $user,
            sprintf('Proposal disetujui Kaprodi. Dosen Pembimbing: %s.', $supervisor->name)
        );

        return back()->with('success', sprintf('Topik disetujui dan dialokasikan ke %s.', $supervisor->name));
    }

    public function autoScheduleSingle(Request $request, ThesisProject $thesis, DefenseSchedulerService $scheduler): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->isCoordinator(), 403);

        try {
            $schedule = $scheduler->scheduleThesis($thesis, $user);

            return back()->with(
                'success',
                sprintf(
                    'Jadwal sidang berhasil di-plot otomatis: %s (%s–%s) di %s!',
                    $schedule->scheduled_date?->format('d M Y'),
                    $schedule->start_time,
                    $schedule->end_time,
                    $schedule->room?->code
                )
            );
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function autoScheduleBatch(Request $request, DefenseSchedulerService $scheduler): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless($user->isCoordinator(), 403);

        $result = $scheduler->batchScheduleAllReady($user);

        if ($result['scheduled_count'] === 0 && $result['failed'] === []) {
            return back()->with('error', 'Tidak ada mahasiswa berstatus "Siap Sidang Skripsi" dalam antrean saat ini.');
        }

        if ($result['failed'] !== []) {
            return back()->with(
                'error',
                sprintf('Berhasil menjadwalkan %d sidang, namun %d gagal: %s', $result['scheduled_count'], count($result['failed']), implode('; ', $result['failed']))
            );
        }

        return back()->with(
            'success',
            sprintf('Batch Auto-Scheduler selesai! %d sidang skripsi berhasil dijadwalkan tanpa bentrok.', $result['scheduled_count'])
        );
    }

    public function finalizeDefense(Request $request, DefenseSchedule $defenseSchedule): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_unless(
            $user->isCoordinator() || ($user->isLecturer() && in_array($user->id, [
                (int) $defenseSchedule->supervisor_id,
                (int) $defenseSchedule->examiner_1_id,
                (int) $defenseSchedule->examiner_2_id,
            ], true)),
            403
        );

        $validated = $request->validate([
            'final_score' => ['required', 'numeric', 'min:50', 'max:100'],
        ]);

        $score = round((float) $validated['final_score'], 1);
        $grade = match (true) {
            $score >= 90 => 'A',
            $score >= 85 => 'A-',
            $score >= 80 => 'B+',
            $score >= 75 => 'B',
            $score >= 70 => 'B-',
            default => 'C',
        };

        $defenseSchedule->update([
            'status' => 'completed',
            'final_score' => $score,
            'grade_letter' => $grade,
        ]);

        $defenseSchedule->thesisProject->transitionTo(
            ThesisStatus::COMPLETED,
            $user,
            sprintf('Mahasiswa dinyatakan LULUS sidang skripsi dengan nilai akhir %.1f (%s).', $score, $grade)
        );

        return back()->with('success', sprintf('Nilai sidang berhasil disahkan: %.1f (Grade %s).', $score, $grade));
    }
}
