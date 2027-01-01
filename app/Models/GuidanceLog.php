<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'thesis_project_id',
    'meeting_date',
    'mode',
    'topic_discussed',
    'action_items',
    'is_verified',
    'verified_at',
])]
class GuidanceLog extends Model
{
    protected function casts(): array
    {
        return [
            'meeting_date' => 'date:Y-m-d',
            'is_verified' => 'boolean',
            'verified_at' => 'datetime',
        ];
    }

    public function thesisProject(): BelongsTo
    {
        return $this->belongsTo(ThesisProject::class);
    }
}
