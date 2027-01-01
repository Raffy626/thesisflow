<?php

namespace App\Http\Controllers;

use App\Enums\ThesisStatus;
use App\Enums\UserRole;
use App\Models\ArchivedThesis;
use App\Models\DefenseRoom;
use App\Models\DefenseSchedule;
use App\Models\ThesisActivityLog;
use App\Models\ThesisProject;
use App\Models\ThesisRevision;
use App\Models\User;
use App\Services\RevisionDiffService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request, RevisionDiffService $diffService): Response
    {
        /** @var User $user */
        $user = $request->user();

        $researchFields = [
            'Artificial Intelligence & NLP',
            'Software Engineering & Cloud',
            'Cyber Security & Networks',
            'Data Science & Analytics',
        ];

        // Serialize helper for ThesisProject
        $serializeThesis = function (ThesisProject $thesis) use ($diffService): array {
            $thesis->loadMissing([
                'student',
                'supervisor',
                'revisions.reviewer',
                'guidanceLogs',
                'defenseSchedule.room',
                'defenseSchedule.supervisor',
                'defenseSchedule.examinerOne',
                'defenseSchedule.examinerTwo',
                'activityLogs.actor',
            ]);

            $revisionsByChapterVersion = $thesis->revisions
                ->keyBy(fn (ThesisRevision $r) => $r->chapter_number.'-'.$r->version_number);

            $revisions = $thesis->revisions->map(function (ThesisRevision $rev) use ($revisionsByChapterVersion, $diffService): array {
                $prevKey = $rev->chapter_number.'-'.($rev->version_number - 1);
                /** @var ?ThesisRevision $previous */
                $previous = $rev->version_number > 1 ? $revisionsByChapterVersion->get($prevKey) : null;

                return [
                    'id' => $rev->id,
                    'chapter_number' => $rev->chapter_number,
                    'version_number' => $rev->version_number,
                    'document_url' => $rev->document_url,
                    'content_text' => $rev->content_text,
                    'student_notes' => $rev->student_notes,
                    'review_status' => $rev->review_status,
                    'lecturer_feedback' => $rev->lecturer_feedback,
                    'reviewer_name' => $rev->reviewer?->name,
                    'reviewed_at' => $rev->reviewed_at?->format('d M Y H:i'),
                    'created_at' => $rev->created_at?->format('d M Y H:i'),
                    'diff_from_previous' => $previous
                        ? $diffService->diff($previous->content_text, $rev->content_text)
                        : null,
                ];
            })->values()->all();

            $statusEnum = $thesis->status instanceof ThesisStatus
                ? $thesis->status
                : ThesisStatus::from((string) $thesis->status);

            $sched = $thesis->defenseSchedule;

            return [
                'id' => $thesis->id,
                'title' => $thesis->title,
                'abstract' => $thesis->abstract,
                'research_field' => $thesis->research_field,
                'keywords' => $thesis->keywords ?? [],
                'status' => $statusEnum->value,
                'status_label' => $statusEnum->label(),
                'current_chapter' => $thesis->current_chapter,
                'similarity_score' => $thesis->similarity_score,
                'most_similar_archive_title' => $thesis->most_similar_archive_title,
                'approved_at' => $thesis->approved_at?->format('d M Y'),
                'ready_for_defense_at' => $thesis->ready_for_defense_at?->format('d M Y'),
                'student' => [
                    'id' => $thesis->student?->id,
                    'name' => $thesis->student?->name,
                    'identifier' => $thesis->student?->identifier,
                    'email' => $thesis->student?->email,
                ],
                'supervisor' => $thesis->supervisor ? [
                    'id' => $thesis->supervisor->id,
                    'name' => $thesis->supervisor->name,
                    'identifier' => $thesis->supervisor->identifier,
                    'specialization' => $thesis->supervisor->specialization,
                ] : null,
                'revisions' => $revisions,
                'guidance_logs' => $thesis->guidanceLogs->map(fn ($log) => [
                    'id' => $log->id,
                    'meeting_date' => $log->meeting_date?->format('Y-m-d'),
                    'meeting_date_formatted' => $log->meeting_date?->format('d M Y'),
                    'mode' => $log->mode,
                    'topic_discussed' => $log->topic_discussed,
                    'action_items' => $log->action_items,
                    'is_verified' => $log->is_verified,
                ])->values()->all(),
                'verified_guidance_count' => $thesis->guidanceLogs->where('is_verified', true)->count(),
                'defense_schedule' => $sched ? [
                    'id' => $sched->id,
                    'scheduled_date' => $sched->scheduled_date?->format('d M Y'),
                    'raw_date' => $sched->scheduled_date?->format('Y-m-d'),
                    'start_time' => $sched->start_time,
                    'end_time' => $sched->end_time,
                    'status' => $sched->status,
                    'final_score' => $sched->final_score,
                    'grade_letter' => $sched->grade_letter,
                    'scheduler_notes' => $sched->scheduler_notes,
                    'room' => [
                        'code' => $sched->room?->code,
                        'name' => $sched->room?->name,
                        'campus' => $sched->room?->campus,
                    ],
                    'supervisor_name' => $sched->supervisor?->name,
                    'examiner_1_name' => $sched->examinerOne?->name,
                    'examiner_2_name' => $sched->examinerTwo?->name,
                ] : null,
                'activity_logs' => $thesis->activityLogs->take(8)->map(fn (ThesisActivityLog $act) => [
                    'id' => $act->id,
                    'action' => $act->action,
                    'from_status' => $act->from_status,
                    'to_status' => $act->to_status,
                    'description' => $act->description,
                    'actor_name' => $act->actor?->name ?? 'System Engine',
                    'created_at' => $act->created_at?->diffForHumans(),
                ])->values()->all(),
            ];
        };

        $studentThesis = null;
        if ($user->isStudent()) {
            $project = ThesisProject::query()->where('student_id', $user->id)->first();
            $studentThesis = $project ? $serializeThesis($project) : null;
        }

        $supervisedTheses = [];
        $examinerSchedules = [];
        if ($user->isLecturer()) {
            $supervisedTheses = ThesisProject::query()
                ->where('supervisor_id', $user->id)
                ->orderByRaw("CASE WHEN status = 'in_progress' THEN 0 WHEN status = 'ready_for_defense' THEN 1 ELSE 2 END")
                ->get()
                ->map($serializeThesis)
                ->values()
                ->all();

            $examinerSchedules = DefenseSchedule::query()
                ->with(['thesisProject.student', 'room', 'supervisor', 'examinerOne', 'examinerTwo'])
                ->where(function ($q) use ($user) {
                    $q->where('supervisor_id', $user->id)
                        ->orWhere('examiner_1_id', $user->id)
                        ->orWhere('examiner_2_id', $user->id);
                })
                ->orderBy('scheduled_date')
                ->orderBy('start_time')
                ->get()
                ->map(fn (DefenseSchedule $s) => [
                    'id' => $s->id,
                    'thesis_title' => $s->thesisProject?->title,
                    'student_name' => $s->thesisProject?->student?->name,
                    'student_nim' => $s->thesisProject?->student?->identifier,
                    'role_in_defense' => (int) $s->supervisor_id === $user->id ? 'Pembimbing' : 'Dosen Penguji',
                    'scheduled_date' => $s->scheduled_date?->format('d M Y'),
                    'start_time' => $s->start_time,
                    'end_time' => $s->end_time,
                    'room_code' => $s->room?->code,
                    'room_campus' => $s->room?->campus,
                    'status' => $s->status,
                    'final_score' => $s->final_score,
                    'grade_letter' => $s->grade_letter,
                ])
                ->values()
                ->all();
        }

        $allTheses = [];
        $lecturers = [];
        $rooms = [];
        if ($user->isCoordinator()) {
            $allTheses = ThesisProject::query()
                ->latest()
                ->get()
                ->map($serializeThesis)
                ->values()
                ->all();

            $lecturers = User::query()
                ->where('role', UserRole::LECTURER->value)
                ->withCount(['supervisedTheses as active_supervisees_count' => function ($q) {
                    $q->where('status', '!=', ThesisStatus::COMPLETED->value);
                }])
                ->get()
                ->map(fn (User $l) => [
                    'id' => $l->id,
                    'name' => $l->name,
                    'identifier' => $l->identifier,
                    'specialization' => $l->specialization,
                    'active_count' => $l->active_supervisees_count,
                    'max_supervisees' => $l->max_supervisees,
                ])
                ->values()
                ->all();

            $rooms = DefenseRoom::query()->get(['id', 'code', 'name', 'campus', 'capacity', 'is_active'])->toArray();
        }

        $archivedTheses = ArchivedThesis::query()
            ->orderByDesc('graduation_year')
            ->get()
            ->map(fn (ArchivedThesis $a) => [
                'id' => $a->id,
                'title' => $a->title,
                'author_name' => $a->author_name,
                'author_nim' => $a->author_nim,
                'graduation_year' => $a->graduation_year,
                'research_field' => $a->research_field,
                'abstract' => $a->abstract,
                'keywords' => $a->keywords ?? [],
            ])
            ->values()
            ->all();

        $globalMetrics = [
            'total_projects' => ThesisProject::query()->count(),
            'proposed_count' => ThesisProject::query()->where('status', ThesisStatus::TOPIC_PROPOSED->value)->count(),
            'in_progress_count' => ThesisProject::query()->whereIn('status', [
                ThesisStatus::TOPIC_APPROVED->value,
                ThesisStatus::IN_PROGRESS->value,
                ThesisStatus::REVISION_REQUESTED->value,
            ])->count(),
            'ready_defense_count' => ThesisProject::query()->where('status', ThesisStatus::READY_FOR_DEFENSE->value)->count(),
            'scheduled_count' => ThesisProject::query()->where('status', ThesisStatus::DEFENSE_SCHEDULED->value)->count(),
            'completed_count' => ThesisProject::query()->where('status', ThesisStatus::COMPLETED->value)->count(),
            'high_similarity_alerts' => ThesisProject::query()->where('similarity_score', '>=', 50)->count(),
        ];

        return Inertia::render('Dashboard', [
            'researchFields' => $researchFields,
            'studentThesis' => $studentThesis,
            'supervisedTheses' => $supervisedTheses,
            'examinerSchedules' => $examinerSchedules,
            'allTheses' => $allTheses,
            'lecturers' => $lecturers,
            'rooms' => $rooms,
            'archivedTheses' => $archivedTheses,
            'globalMetrics' => $globalMetrics,
        ]);
    }
}
