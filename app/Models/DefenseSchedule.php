<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'thesis_project_id',
    'room_id',
    'supervisor_id',
    'examiner_1_id',
    'examiner_2_id',
    'scheduled_date',
    'start_time',
    'end_time',
    'status',
    'final_score',
    'grade_letter',
    'scheduler_notes',
])]
class DefenseSchedule extends Model
{
    protected function casts(): array
    {
        return [
            'scheduled_date' => 'date:Y-m-d',
            'final_score' => 'float',
        ];
    }

    public function thesisProject(): BelongsTo
    {
        return $this->belongsTo(ThesisProject::class);
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(DefenseRoom::class, 'room_id');
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'supervisor_id');
    }

    public function examinerOne(): BelongsTo
    {
        return $this->belongsTo(User::class, 'examiner_1_id');
    }

    public function examinerTwo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'examiner_2_id');
    }
}
