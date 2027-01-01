import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarClock,
    FileDiff,
    GitBranch,
    GraduationCap,
    KeyRound,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import TopicSimilarityCopilot from '@/Components/TopicSimilarityCopilot';
import { AuthUser } from '@/types/thesis';

interface DemoAccount {
    role: 'student' | 'lecturer' | 'coordinator';
    badge: string;
    name: string;
    email: string;
    identifier: string;
    highlight: string;
}

interface Props {
    demoAccounts: DemoAccount[];
    stats: {
        active_theses: number;
        archived_corpus: number;
        scheduled_defenses: number;
        ready_for_defense: number;
    };
}

export default function Welcome({ demoAccounts, stats }: Props) {
    const { auth } = usePage<{ auth: { user: AuthUser | null } }>().props;
    const [loadingRole, setLoadingRole] = useState<string | null>(null);
    const [showManualLogin, setShowManualLogin] = useState(false);

    const loginForm = useForm({
        email: 'raffy.pasha@thesisflow.ac.id',
        password: 'password123',
    });

    const handleDemoLogin = (role: string, email: string) => {
        setLoadingRole(role);
        router.post(
            '/auth/demo-login',
            { role, email },
            {
                onFinish: () => setLoadingRole(null),
            },
        );
    };

    const submitManualLogin = (e: React.FormEvent) => {
        e.preventDefault();
        loginForm.post('/auth/login');
    };

    return (
        <>
            <Head title="Platform Manajemen Skripsi, Similarity Copilot & Auto-Scheduler Sidang" />

            <div className="min-h-screen bg-slate-50">
                {/* Top Navigation */}
                <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
                    <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
                                <GraduationCap className="h-5 w-5" />
                            </div>
                            <div>
                                <span className="text-base font-extrabold tracking-tight text-slate-900">
                                    Thesis<span className="text-indigo-600">Flow</span>
                                </span>
                                <span className="ml-2 hidden rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600 sm:inline-block">
                                    Laravel 13 • Inertia React • TypeScript
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            {auth?.user ? (
                                <Link
                                    href="/dashboard"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
                                >
                                    Buka Dashboard ({auth.user.name})
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setShowManualLogin((v) => !v)}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    <KeyRound className="h-3.5 w-3.5" />
                                    {showManualLogin ? 'Tutup Form Login' : 'Login Email / Password'}
                                </button>
                            )}
                        </div>
                    </div>
                </header>

                <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                    {/* Optional Standard Login Drawer */}
                    {showManualLogin && (
                        <form
                            onSubmit={submitManualLogin}
                            className="mb-8 mx-auto max-w-md rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm space-y-3"
                        >
                            <div className="text-sm font-bold text-slate-900">Login Akun Kampus</div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700">Email Kampus</label>
                                <input
                                    type="email"
                                    required
                                    value={loginForm.data.email}
                                    onChange={(e) => loginForm.setData('email', e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                />
                                {loginForm.errors.email && (
                                    <p className="mt-1 text-xs text-rose-600">{loginForm.errors.email}</p>
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700">
                                    Password (default demo: <code className="font-mono">password123</code>)
                                </label>
                                <input
                                    type="password"
                                    required
                                    value={loginForm.data.password}
                                    onChange={(e) => loginForm.setData('password', e.target.value)}
                                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={loginForm.processing}
                                className="w-full cursor-pointer rounded-xl bg-indigo-600 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                            >
                                Masuk ke Workspace
                            </button>
                        </form>
                    )}

                    {/* Hero Section */}
                    <div className="text-center max-w-3xl mx-auto space-y-4">
                        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                            <Sparkles className="h-3.5 w-3.5" />
                            Campus Ecosystem & Academic Workflow Engineering
                        </div>
                        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                            Orkestrasi Skripsi, Revisi Bab &{' '}
                            <span className="bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent">
                                Auto-Scheduler Sidang
                            </span>
                        </h1>
                        <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                            Menggantikan proses bimbingan manual di chat & spreadsheet dengan{' '}
                            <strong>TF-IDF Semantic Topic Similarity</strong>, <strong>LCS Chapter Diff Versioning</strong>,{' '}
                            <strong>Strict Lifecycle State Machine</strong>, dan{' '}
                            <strong>Constraint-Satisfaction Defense Scheduler</strong> bebas bentrok.
                        </p>

                        {/* Live Campus Metrics */}
                        <div className="pt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div className="rounded-xl border border-slate-200 bg-white p-3">
                                <div className="font-mono text-xl font-extrabold text-indigo-600">
                                    {stats.active_theses}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500">Skripsi Aktif</div>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-white p-3">
                                <div className="font-mono text-xl font-extrabold text-slate-900">
                                    {stats.archived_corpus}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500">Arsip Korpus Alumni</div>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-white p-3">
                                <div className="font-mono text-xl font-extrabold text-violet-600">
                                    {stats.ready_for_defense}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500">Antrean Siap Sidang</div>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-white p-3">
                                <div className="font-mono text-xl font-extrabold text-emerald-600">
                                    {stats.scheduled_defenses}
                                </div>
                                <div className="text-[11px] font-medium text-slate-500">Sidang Terjadwal</div>
                            </div>
                        </div>
                    </div>

                    {/* 1-Click Recruiter Demo Login Cards */}
                    <section className="mt-10">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-sm font-extrabold tracking-wider text-slate-500 uppercase">
                                Instant 1-Click Demo Login (Tanpa Registrasi)
                            </h2>
                            <span className="text-xs text-slate-500">
                                Bisa berpindah role kapan saja dari top-bar dashboard
                            </span>
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                            {demoAccounts.map((acc) => (
                                <div
                                    key={acc.role}
                                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-indigo-400 hover:shadow-md"
                                >
                                    <div>
                                        <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                                            {acc.badge}
                                        </span>
                                        <h3 className="mt-3 text-base font-extrabold text-slate-900">{acc.name}</h3>
                                        <p className="font-mono text-xs text-slate-500">
                                            {acc.identifier} • {acc.email}
                                        </p>
                                        <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{acc.highlight}</p>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={loadingRole !== null}
                                        onClick={() => handleDemoLogin(acc.role, acc.email)}
                                        className="mt-5 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-600 disabled:opacity-50"
                                    >
                                        {loadingRole === acc.role ? 'Membuka Workspace...' : `Masuk sebagai ${acc.badge}`}
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Engineering Highlights + Live Interactive Similarity Sandbox */}
                    <section className="mt-12 grid gap-8 lg:grid-cols-12">
                        <div className="space-y-4 lg:col-span-5">
                            <h2 className="text-lg font-extrabold text-slate-900">
                                Arsitektur Software Engineering di Balik ThesisFlow
                            </h2>

                            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                    <Sparkles className="h-4 w-4 text-indigo-600" />
                                    1. Hybrid TF-IDF & Bigram Topic Similarity
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                    Menghapus stopword akademik generik, melakukan stemming ringan Bahasa Indonesia, dan
                                    menghitung Cosine Similarity + Bigram Jaccard terhadap arsip alumni untuk mencegah duplikasi topik.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                    <CalendarClock className="h-4 w-4 text-cyan-600" />
                                    2. Constraint-Satisfaction Defense Auto-Scheduler
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                    Menyelesaikan pencocokan multi-constraint (ketersediaan hari/jam Pembimbing, 2 Dosen Penguji
                                    sesuai spesialisasi & pemerataan beban kerja, serta kapasitas ruangan) dalam transaksi atomik.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                    <FileDiff className="h-4 w-4 text-emerald-600" />
                                    3. LCS Chapter Versioning & Line Diff Engine
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                    Algoritma Longest Common Subsequence (LCS) membandingkan antar versi draft Bab 1–5 sehingga
                                    dosen pembimbing melihat tepat baris yang ditambah/dihapus mahasiswa.
                                </p>
                            </div>

                            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                    <GitBranch className="h-4 w-4 text-violet-600" />
                                    4. Strict State Machine & Immutable Audit Trail
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                    Setiap perpindahan status skripsi divalidasi oleh PHP Backed Enum State Machine dan tercatat
                                    permanen pada tabel <code className="font-mono">thesis_activity_logs</code>.
                                </p>
                            </div>
                        </div>

                        <div className="lg:col-span-7">
                            <TopicSimilarityCopilot />
                        </div>
                    </section>
                </main>

                <footer className="mt-12 border-t border-slate-200 bg-white py-6">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
                        <div className="flex items-center gap-1.5">
                            <ShieldCheck className="h-4 w-4 text-indigo-600" />
                            <span>ThesisFlow — Modern Laravel 13 + Inertia React + TypeScript Portfolio Project</span>
                        </div>
                        <span>Computer Science Campus Ecosystem</span>
                    </div>
                </footer>
            </div>
        </>
    );
}
