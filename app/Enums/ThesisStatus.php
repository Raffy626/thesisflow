<?php

namespace App\Enums;

use InvalidArgumentException;

enum ThesisStatus: string
{
    case TOPIC_PROPOSED = 'topic_proposed';
    case TOPIC_APPROVED = 'topic_approved';
    case IN_PROGRESS = 'in_progress';
    case REVISION_REQUESTED = 'revision_requested';
    case READY_FOR_DEFENSE = 'ready_for_defense';
    case DEFENSE_SCHEDULED = 'defense_scheduled';
    case COMPLETED = 'completed';

    public function label(): string
    {
        return match ($this) {
            self::TOPIC_PROPOSED => 'Proposal Diajukan',
            self::TOPIC_APPROVED => 'Topik Disetujui',
            self::IN_PROGRESS => 'Bimbingan Bab Berjalan',
            self::REVISION_REQUESTED => 'Perlu Revisi Dosen',
            self::READY_FOR_DEFENSE => 'Siap Sidang Skripsi',
            self::DEFENSE_SCHEDULED => 'Sidang Terjadwal',
            self::COMPLETED => 'Lulus Sidang',
        };
    }

    /**
     * Valid next states in the Thesis lifecycle state machine.
     *
     * @return list<self>
     */
    public function allowedTransitions(): array
    {
        return match ($this) {
            self::TOPIC_PROPOSED => [self::TOPIC_APPROVED, self::REVISION_REQUESTED],
            self::TOPIC_APPROVED => [self::IN_PROGRESS, self::REVISION_REQUESTED],
            self::IN_PROGRESS => [self::REVISION_REQUESTED, self::READY_FOR_DEFENSE, self::IN_PROGRESS],
            self::REVISION_REQUESTED => [self::TOPIC_PROPOSED, self::TOPIC_APPROVED, self::IN_PROGRESS, self::READY_FOR_DEFENSE],
            self::READY_FOR_DEFENSE => [self::DEFENSE_SCHEDULED, self::REVISION_REQUESTED],
            self::DEFENSE_SCHEDULED => [self::COMPLETED, self::READY_FOR_DEFENSE],
            self::COMPLETED => [],
        };
    }

    public function canTransitionTo(self $next): bool
    {
        if ($this === $next) {
            return true;
        }

        return in_array($next, $this->allowedTransitions(), true);
    }

    public function assertCanTransitionTo(self $next): void
    {
        if (! $this->canTransitionTo($next)) {
            throw new InvalidArgumentException(
                sprintf('Transisi status tidak valid dari [%s] ke [%s].', $this->label(), $next->label())
            );
        }
    }
}
