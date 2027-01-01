<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable([
    'title',
    'author_name',
    'author_nim',
    'graduation_year',
    'research_field',
    'abstract',
    'keywords',
])]
class ArchivedThesis extends Model
{
    protected function casts(): array
    {
        return [
            'graduation_year' => 'integer',
            'keywords' => 'array',
        ];
    }
}
