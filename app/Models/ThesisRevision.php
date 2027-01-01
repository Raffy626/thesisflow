<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'thesis_project_id',
    'submitted_by',
    'reviewed_by',
    'chapter_number',
    'version_number',
    'document_url',
    'content_text',
    'student_notes',
    'review_status',
    'lecturer_feedback',
    'reviewed_at',
])]
class ThesisRevision extends Model
{
    protected function casts(): array
    {
        return [
            'chapter_number' => 'integer',
            'version_number' => 'integer',
            'reviewed_at' => 'datetime',
        ];
    }

    public function thesisProject(): BelongsTo
    {
        return $this->belongsTo(ThesisProject::class);
    }

    public function submitter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'submitted_by');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
