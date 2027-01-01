<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable([
    'name',
    'email',
    'password',
    'role',
    'identifier',
    'department',
    'specialization',
    'max_supervisees',
    'avatar_color',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'max_supervisees' => 'integer',
        ];
    }

    public function getRoleLabelAttribute(): string
    {
        return $this->role instanceof UserRole
            ? $this->role->label()
            : (UserRole::tryFrom((string) $this->role)?->label() ?? 'User');
    }

    public function isStudent(): bool
    {
        return $this->role === UserRole::STUDENT;
    }

    public function isLecturer(): bool
    {
        return $this->role === UserRole::LECTURER;
    }

    public function isCoordinator(): bool
    {
        return $this->role === UserRole::COORDINATOR;
    }

    public function thesisProject(): HasOne
    {
        return $this->hasOne(ThesisProject::class, 'student_id');
    }

    public function supervisedTheses(): HasMany
    {
        return $this->hasMany(ThesisProject::class, 'supervisor_id');
    }

    public function availabilities(): HasMany
    {
        return $this->hasMany(LecturerAvailability::class, 'lecturer_id');
    }
}
