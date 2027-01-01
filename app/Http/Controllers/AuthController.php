<?php

namespace App\Http\Controllers;

use App\Enums\ThesisStatus;
use App\Enums\UserRole;
use App\Models\ArchivedThesis;
use App\Models\DefenseSchedule;
use App\Models\ThesisProject;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function welcome(): Response
    {
        $demoAccounts = [
            [
                'role' => 'student',
                'badge' => 'Mahasiswa Skripsi',
                'name' => 'Raffy Reshaina Pasha',
                'email' => 'raffy.pasha@thesisflow.ac.id',
                'identifier' => 'NIM 2602118492',
                'highlight' => 'Progres Bab 3 • Uji kemiripan judul TF-IDF, unggah revisi & lihat LCS Diff Bab 2 v1→v2.',
            ],
            [
                'role' => 'lecturer',
                'badge' => 'Dosen Pembimbing & Penguji',
                'name' => 'Dr. Ir. Hendra Wijaya, M.Kom.',
                'email' => 'hendra.wijaya@thesisflow.ac.id',
                'identifier' => 'NIDN 0314088501',
                'highlight' => 'AI & NLP • Review draft Bab 3 mahasiswa, verifikasi log bimbingan & ACC siap sidang.',
            ],
            [
                'role' => 'coordinator',
                'badge' => 'Kaprodi / Koordinator Skripsi',
                'name' => 'Prof. Dr. Sari Kusuma, M.T.',
                'email' => 'coordinator@thesisflow.ac.id',
                'identifier' => 'NIDN 0308017801',
                'highlight' => 'Back-Office • Evaluasi proposal duplikat, alokasi pembimbing & 1-Click Auto-Scheduler Sidang.',
            ],
        ];

        return Inertia::render('Welcome', [
            'demoAccounts' => $demoAccounts,
            'stats' => [
                'active_theses' => ThesisProject::query()->count(),
                'archived_corpus' => ArchivedThesis::query()->count(),
                'scheduled_defenses' => DefenseSchedule::query()->count(),
                'ready_for_defense' => ThesisProject::query()->where('status', ThesisStatus::READY_FOR_DEFENSE->value)->count(),
            ],
        ]);
    }

    public function demoLogin(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'role' => ['nullable', 'string', 'in:student,lecturer,coordinator'],
            'email' => ['nullable', 'email'],
        ]);

        $targetEmail = $validated['email'] ?? match ($validated['role'] ?? 'student') {
            'lecturer' => 'hendra.wijaya@thesisflow.ac.id',
            'coordinator' => 'coordinator@thesisflow.ac.id',
            default => 'raffy.pasha@thesisflow.ac.id',
        };

        $user = User::query()->where('email', $targetEmail)->first();

        if (! $user && isset($validated['role'])) {
            $user = User::query()->where('role', $validated['role'])->first();
        }

        if (! $user) {
            return back()->with('error', 'Akun demo belum tersedia. Silakan reset data demo terlebih dahulu.');
        }

        Auth::login($user, true);
        $request->session()->regenerate();

        return redirect()->route('dashboard')->with(
            'success',
            sprintf('Masuk sebagai %s (%s).', $user->name, $user->role_label)
        );
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, true)) {
            return back()->withErrors([
                'email' => 'Email atau password tidak sesuai (gunakan password123 untuk akun demo).',
            ]);
        }

        $request->session()->regenerate();

        return redirect()->intended(route('dashboard'));
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('welcome');
    }

    public function resetDemo(Request $request): RedirectResponse
    {
        $currentEmail = $request->user()?->email ?? 'raffy.pasha@thesisflow.ac.id';
        $currentRole = $request->user()?->role ?? UserRole::STUDENT;

        Artisan::call('migrate:fresh', [
            '--seed' => true,
            '--force' => true,
        ]);

        $reloadedUser = User::query()->where('email', $currentEmail)->first()
            ?? User::query()->where('role', $currentRole instanceof UserRole ? $currentRole->value : $currentRole)->first();

        if ($reloadedUser) {
            Auth::login($reloadedUser, true);
            $request->session()->regenerate();
        }

        return redirect()->route('dashboard')->with('success', 'Dataset demo kampus berhasil di-reset ke kondisi awal.');
    }
}
