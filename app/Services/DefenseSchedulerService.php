<?php

namespace App\Services;

use App\Enums\ThesisStatus;
use App\Enums\UserRole;
use App\Models\DefenseRoom;
use App\Models\DefenseSchedule;
use App\Models\LecturerAvailability;
use App\Models\ThesisProject;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DefenseSchedulerService
{
    /**
     * Standard 90-minute university thesis defense time blocks.
     *
     * @var list<array{start: string, end: string}>
     */
    private const TIME_SLOTS = [
        ['start' => '09:00', 'end' => '10:30'],
        ['start' => '11:00', 'end' => '12:30'],
        ['start' => '13:30', 'end' => '15:00'],
        ['start' => '15:30', 'end' => '17:00'],
    ];

    /**
     * Automatically find a conflict-free room, 2 domain-matched examiners, and date/time slot
     * for a thesis project in READY_FOR_DEFENSE status.
     */
    public function scheduleThesis(ThesisProject $thesis, ?User $actor = null, ?string $fromDate = null): DefenseSchedule
    {
        return DB::transaction(function () use ($thesis, $actor, $fromDate): DefenseSchedule {
            $thesis->refresh();

            if ($thesis->status !== ThesisStatus::READY_FOR_DEFENSE) {
                throw new RuntimeException('Hanya skripsi berstatus "Siap Sidang Skripsi" yang dapat dijadwalkan.');
            }

            if (! $thesis->supervisor_id) {
                throw new RuntimeException('Skripsi belum memiliki Dosen Pembimbing.');
            }

            if ($thesis->defenseSchedule()->exists()) {
                throw new RuntimeException('Skripsi ini sudah memiliki jadwal sidang aktif.');
            }

            $rooms = DefenseRoom::query()->where('is_active', true)->orderBy('id')->get();
            if ($rooms->isEmpty()) {
                throw new RuntimeException('Tidak ada ruangan sidang aktif yang tersedia.');
            }

            $examinerPool = $this->rankCandidateExaminers($thesis);
            if ($examinerPool->count() < 2) {
                throw new RuntimeException('Jumlah dosen penguji tidak mencukupi (minimal 2 dosen selain pembimbing).');
            }

            $cursorDate = $fromDate
                ? Carbon::parse($fromDate)->startOfDay()
                : now()->addDays(2)->startOfDay();

            // Search across the next 21 calendar days (weekdays Monday=1 .. Friday=5)
            for ($offset = 0; $offset < 21; $offset++) {
                $candidateDate = $cursorDate->copy()->addDays($offset);
                if ($candidateDate->isWeekend()) {
                    continue;
                }

                $dayOfWeek = $candidateDate->dayOfWeekIso; // 1..5
                $dateString = $candidateDate->toDateString();

                $existingOnDate = DefenseSchedule::query()
                    ->whereDate('scheduled_date', $dateString)
                    ->lockForUpdate()
                    ->get();

                foreach (self::TIME_SLOTS as $slot) {
                    $start = $slot['start'];
                    $end = $slot['end'];

                    // Constraint 1: Supervisor must be available on day/time and free from conflicts
                    if (! $this->isLecturerAvailable($thesis->supervisor_id, $dayOfWeek, $start, $end, $existingOnDate)) {
                        continue;
                    }

                    // Constraint 2: Pick an available active room free from conflicts
                    $availableRoom = $rooms->first(
                        fn (DefenseRoom $room) => ! $this->hasRoomConflict($room->id, $start, $end, $existingOnDate)
                    );

                    if (! $availableRoom) {
                        continue;
                    }

                    // Constraint 3: Pick top 2 ranked examiners who are available & conflict-free
                    $availableExaminers = $examinerPool
                        ->filter(fn (User $lecturer) => $this->isLecturerAvailable($lecturer->id, $dayOfWeek, $start, $end, $existingOnDate))
                        ->values();

                    if ($availableExaminers->count() < 2) {
                        continue;
                    }

                    /** @var User $examiner1 */
                    $examiner1 = $availableExaminers[0];
                    /** @var User $examiner2 */
                    $examiner2 = $availableExaminers[1];

                    $specMatches = collect([$examiner1, $examiner2])
                        ->filter(fn (User $u) => $u->specialization === $thesis->research_field)
                        ->count();

                    $notes = sprintf(
                        'Auto-plotted conflict-free: %d/2 penguji sesuai bidang [%s], 0 bentrok jadwal pada Pembimbing, 2 Penguji & %s.',
                        $specMatches,
                        $thesis->research_field,
                        $availableRoom->code
                    );

                    $schedule = DefenseSchedule::query()->create([
                        'thesis_project_id' => $thesis->id,
                        'room_id' => $availableRoom->id,
                        'supervisor_id' => $thesis->supervisor_id,
                        'examiner_1_id' => $examiner1->id,
                        'examiner_2_id' => $examiner2->id,
                        'scheduled_date' => $dateString,
                        'start_time' => $start,
                        'end_time' => $end,
                        'status' => 'scheduled',
                        'scheduler_notes' => $notes,
                    ]);

                    $thesis->transitionTo(
                        ThesisStatus::DEFENSE_SCHEDULED,
                        $actor,
                        sprintf(
                            'Sidang dijadwalkan otomatis pada %s (%s–%s) di %s bersama %s & %s.',
                            $dateString,
                            $start,
                            $end,
                            $availableRoom->code,
                            $examiner1->name,
                            $examiner2->name
                        )
                    );

                    return $schedule->load(['room', 'supervisor', 'examinerOne', 'examinerTwo']);
                }
            }

            throw new RuntimeException('Tidak ditemukan slot waktu tanpa bentrok dalam 21 hari kerja ke depan.');
        });
    }

    /**
     * Batch schedule all theses currently waiting in READY_FOR_DEFENSE status.
     *
     * @return array{scheduled_count: int, failed: list<string>}
     */
    public function batchScheduleAllReady(?User $actor = null): array
    {
        $readyTheses = ThesisProject::query()
            ->where('status', ThesisStatus::READY_FOR_DEFENSE->value)
            ->whereDoesntHave('defenseSchedule')
            ->orderBy('ready_for_defense_at')
            ->orderBy('id')
            ->get();

        $scheduledCount = 0;
        $failed = [];

        foreach ($readyTheses as $thesis) {
            try {
                $this->scheduleThesis($thesis, $actor);
                $scheduledCount++;
            } catch (RuntimeException $e) {
                $failed[] = $thesis->title.': '.$e->getMessage();
            }
        }

        return [
            'scheduled_count' => $scheduledCount,
            'failed' => $failed,
        ];
    }

    /**
     * Rank lecturers by domain specialization match first, then lowest examiner workload.
     *
     * @return Collection<int, User>
     */
    private function rankCandidateExaminers(ThesisProject $thesis): Collection
    {
        $lecturers = User::query()
            ->where('role', UserRole::LECTURER->value)
            ->where('id', '!=', $thesis->supervisor_id)
            ->get();

        $examinerCounts = [];
        foreach (DefenseSchedule::query()->get(['examiner_1_id', 'examiner_2_id']) as $sched) {
            $examinerCounts[$sched->examiner_1_id] = ($examinerCounts[$sched->examiner_1_id] ?? 0) + 1;
            $examinerCounts[$sched->examiner_2_id] = ($examinerCounts[$sched->examiner_2_id] ?? 0) + 1;
        }

        return $lecturers
            ->sortByDesc(function (User $lecturer) use ($thesis, $examinerCounts): int {
                $domainBonus = $lecturer->specialization === $thesis->research_field ? 100 : 20;
                $workloadPenalty = ($examinerCounts[$lecturer->id] ?? 0) * 12;

                return $domainBonus - $workloadPenalty;
            })
            ->values();
    }

    /**
     * @param  Collection<int, DefenseSchedule>  $existingOnDate
     */
    private function isLecturerAvailable(
        int $lecturerId,
        int $dayOfWeek,
        string $start,
        string $end,
        Collection $existingOnDate
    ): bool {
        $availabilities = LecturerAvailability::query()
            ->where('lecturer_id', $lecturerId)
            ->where('day_of_week', $dayOfWeek)
            ->get();

        // If lecturer configured availability slots, require at least one window covering [start, end]
        $hasMatchingWindow = $availabilities->contains(
            fn (LecturerAvailability $window) => $window->start_time <= $start && $window->end_time >= $end
        );

        if (! $hasMatchingWindow) {
            return false;
        }

        // Verify zero time overlap across all scheduled defenses on that date
        foreach ($existingOnDate as $schedule) {
            $involved = in_array($lecturerId, [
                (int) $schedule->supervisor_id,
                (int) $schedule->examiner_1_id,
                (int) $schedule->examiner_2_id,
            ], true);

            if ($involved && $this->timesOverlap($start, $end, $schedule->start_time, $schedule->end_time)) {
                return false;
            }
        }

        return true;
    }

    /**
     * @param  Collection<int, DefenseSchedule>  $existingOnDate
     */
    private function hasRoomConflict(int $roomId, string $start, string $end, Collection $existingOnDate): bool
    {
        return $existingOnDate->contains(function (DefenseSchedule $schedule) use ($roomId, $start, $end): bool {
            return (int) $schedule->room_id === $roomId
                && $this->timesOverlap($start, $end, $schedule->start_time, $schedule->end_time);
        });
    }

    private function timesOverlap(string $startA, string $endA, string $startB, string $endB): bool
    {
        return $startA < $endB && $startB < $endA;
    }
}
