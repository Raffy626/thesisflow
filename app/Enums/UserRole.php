<?php

namespace App\Enums;

enum UserRole: string
{
    case STUDENT = 'student';
    case LECTURER = 'lecturer';
    case COORDINATOR = 'coordinator';

    public function label(): string
    {
        return match ($this) {
            self::STUDENT => 'Mahasiswa Skripsi',
            self::LECTURER => 'Dosen Pembimbing & Penguji',
            self::COORDINATOR => 'Kaprodi / Koordinator Skripsi',
        };
    }
}
