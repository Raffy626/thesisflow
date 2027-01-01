<?php

namespace App\Models;

use App\Enums\ThesisStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable([
    'student_id',
    'supervisor_id',
    'title',
    'abstract',
    'research_field',
    'keywords',
    'status',
    'current_chapter',
    'similarity_score',
    'most_similar_archive_title',
    'approved_at',
    'ready_for_defense_at',
])]
class ThesisProject extends Model
{
    protected function casts(): array
    {
        return [
            'keywords' => 'array',
            'status' => ThesisStatus::class,
            'current_chapter' => 'integer',
            'similarity_score' => 'float',
            'approved_at' => 'datetime',
            'ready_for_defense_at' => 'datetime',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'supervisor_id');
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(ThesisRevision::class)->orderByDesc('chapter_number')->orderByDesc('version_number');
    }

    public function guidanceLogs(): HasMany
    {
        return $this->hasMany(GuidanceLog::class)->orderByDesc('meeting_date');
    }

    public function defenseSchedule(): HasOne
    {
        return $this->hasOne(DefenseSchedule::class);
    }

    public function activityLogs(): HasMany
    {
        return $this->hasMany(ThesisActivityLog::class)->latest();
    }

    public function transitionTo(ThesisStatus $next, ?User $actor = null, string $reason = ''): void
    {
        $current = $this->status instanceof ThesisStatus
            ? $this->status
            : ThesisStatus::from((string) $this->status);

        $current->assertCanTransitionTo($next);

        $previousValue = $current->value;
        $this->status = $next;

        if ($next === ThesisStatus::TOPIC_APPROVED && ! $this->approved_at) {
            $this->approved_at = now();
        }

        if ($next === ThesisStatus::READY_FOR_DEFENSE && ! $this->ready_for_defense_at) {
            $this->ready_for_defense_at = now();
        }

        $this->save();

        $this->activityLogs()->create([
            'actor_id' => $actor?->id,
            'action' => 'status_transition',
            'from_status' => $previousValue,
            'to_status' => $next->value,
            'description' => $reason !== '' ? $reason : sprintf('Status berubah ke %s', $next->label()),
        ]);
    }
}
