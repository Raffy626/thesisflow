import React, { useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ArrowRight, Lock } from 'lucide-react';
import TopicSimilarityCopilot from '@/Components/TopicSimilarityCopilot';
import { BinusBrandLockup, BinusRibbonBar } from '@/Components/BinusBrand';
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
    const [loginTab, setLoginTab] = useState<'quick' | 'credentials'>('quick');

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
            <Head title="Portal Skripsi & Penjadwalan Sidang" />

            <div className="min-h-screen bg-[#F4F6F8] text-[#181916]">
                <BinusRibbonBar />

                {/* Institutional Masthead */}
                <header className="border-b border-[#071930] bg-[#0B2545] text-white">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
                        <BinusBrandLockup inverted />

                        <div className="flex items-center gap-4">
                            <div className="hidden text-right text-xs sm:block">
                                <div className="font-medium text-slate-200">Periode Akademik Genap 2026/2027</div>
                                <div className="font-mono text-[11px] text-[#7CC8F8]">
                                    Kemanggisan • Alam Sutera • Senayan
                                </div>
                            </div>

                            {auth?.user && (
                                <Link
                                    href="/dashboard"
                                    className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#E27F2D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#CC6E20]"
                                >
                                    Lanjut ke Workspace ({auth.user.name.split(' ')[0]})
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            )}
                        </div>
                    </div>
                </header>

                {/* Sub-bar breadcrumb / status */}
                <div className="border-b border-[#D5DCE3] bg-white">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs text-[#525D6A] sm:px-6 lg:px-8">
                        <div>
                            Layanan Akademik Skripsi Terpadu — Pengajuan Topik, Bimbingan Bab, dan Penjadwalan Sidang
                        </div>
                        <div className="flex items-center gap-4 font-mono text-[11px] tabular-nums">
                            <span>
                                Skripsi Aktif: <strong className="text-[#0B2545]">{stats.active_theses}</strong>
                            </span>
                            <span>
                                Arsip Alumni: <strong className="text-[#0B2545]">{stats.archived_corpus}</strong>
                            </span>
                            <span>
                                Siap Sidang: <strong className="text-[#E27F2D]">{stats.ready_for_defense}</strong>
                            </span>
                            <span>
                                Terjadwal: <strong className="text-[#005596]">{stats.scheduled_defenses}</strong>
                            </span>
                        </div>
                    </div>
                </div>

                {/* Main Two-Column Portal Layout */}
                <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                    <div className="grid gap-8 lg:grid-cols-12">
                        {/* Left Column (5 cols): Institutional Sign-In & Role Access Directory */}
                        <div className="space-y-6 lg:col-span-5">
                            <div className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                                <div className="border-b border-[#D5DCE3] border-t-3 border-t-[#005596] px-5 py-4">
                                    <h1 className="font-serif text-xl font-bold text-[#0B2545]">
                                        Akses Portal Akademik
                                    </h1>
                                    <p className="mt-0.5 text-xs text-[#525D6A]">
                                        Masuk sesuai peran akademik untuk mengakses modul bimbingan, evaluasi revisi, atau
                                        alokasi sidang.
                                    </p>

                                    <div className="mt-4 flex border-b border-[#D5DCE3] text-xs font-semibold">
                                        <button
                                            type="button"
                                            onClick={() => setLoginTab('quick')}
                                            className={`cursor-pointer border-b-2 px-3 py-2 transition ${
                                                loginTab === 'quick'
                                                    ? 'border-[#E27F2D] text-[#0B2545]'
                                                    : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                                            }`}
                                        >
                                            Simulasi Peran (1-Klik)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setLoginTab('credentials')}
                                            className={`cursor-pointer border-b-2 px-3 py-2 transition ${
                                                loginTab === 'credentials'
                                                    ? 'border-[#E27F2D] text-[#0B2545]'
                                                    : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                                            }`}
                                        >
                                            Kredensial Email
                                        </button>
                                    </div>
                                </div>

                                {loginTab === 'quick' ? (
                                    <div className="divide-y divide-[#E5E9EE]">
                                        {demoAccounts.map((acc) => (
                                            <div key={acc.role} className="p-4 transition hover:bg-[#F8FAFC]">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="rounded-[3px] bg-[#ECEFF3] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0B2545] uppercase">
                                                                {acc.badge}
                                                            </span>
                                                            <span className="font-mono text-[11px] text-[#525D6A]">
                                                                {acc.identifier}
                                                            </span>
                                                        </div>
                                                        <div className="mt-1.5 text-sm font-bold text-[#181916]">
                                                            {acc.name}
                                                        </div>
                                                        <p className="mt-1 text-xs leading-relaxed text-[#525D6A]">
                                                            {acc.highlight}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="mt-3 flex items-center justify-between">
                                                    <span className="font-mono text-[11px] text-[#525D6A]">
                                                        {acc.email}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        disabled={loadingRole !== null}
                                                        onClick={() => handleDemoLogin(acc.role, acc.email)}
                                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] bg-[#005596] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0B2545] disabled:opacity-50"
                                                    >
                                                        {loadingRole === acc.role ? 'Memuat...' : 'Buka Sesi'}
                                                        <ArrowRight className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <form onSubmit={submitManualLogin} className="space-y-3.5 p-5">
                                        <div>
                                            <label className="block text-xs font-semibold text-[#181916]">
                                                Email Institusi
                                            </label>
                                            <input
                                                type="email"
                                                required
                                                value={loginForm.data.email}
                                                onChange={(e) => loginForm.setData('email', e.target.value)}
                                                className="mt-1 w-full rounded-[5px] border border-[#C5CED8] bg-white px-3 py-2 text-xs text-[#181916] focus:border-[#005596] focus:outline-none"
                                            />
                                            {loginForm.errors.email && (
                                                <p className="mt-1 text-xs text-[#991B1B]">{loginForm.errors.email}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-[#181916]">
                                                Kata Sandi <span className="font-normal text-[#525D6A]">(demo: password123)</span>
                                            </label>
                                            <input
                                                type="password"
                                                required
                                                value={loginForm.data.password}
                                                onChange={(e) => loginForm.setData('password', e.target.value)}
                                                className="mt-1 w-full rounded-[5px] border border-[#C5CED8] bg-white px-3 py-2 text-xs text-[#181916] focus:border-[#005596] focus:outline-none"
                                            />
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={loginForm.processing}
                                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[5px] bg-[#005596] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2545]"
                                        >
                                            <Lock className="h-3.5 w-3.5" />
                                            Masuk Portal
                                        </button>
                                    </form>
                                )}
                            </div>

                            {/* Technical Specification Ledger (Replaces AI-slop feature cards) */}
                            <div className="rounded-[6px] border border-[#D5DCE3] bg-white p-5">
                                <h2 className="font-serif text-base font-bold text-[#0B2545]">
                                    Spesifikasi Teknis Sistem
                                </h2>
                                <dl className="mt-3 divide-y divide-[#ECEFF3] text-xs">
                                    <div className="py-2.5">
                                        <dt className="font-mono text-[11px] font-semibold text-[#005596]">
                                            01 / DETEKSI KEMIRIPAN KORPUS
                                        </dt>
                                        <dd className="mt-0.5 leading-relaxed text-[#525D6A]">
                                            Vektorisasi TF-IDF Cosine Similarity &amp; Bigram Jaccard dengan filter
                                            stopword akademik untuk memeriksa duplikasi topik terhadap arsip alumni.
                                        </dd>
                                    </div>
                                    <div className="py-2.5">
                                        <dt className="font-mono text-[11px] font-semibold text-[#005596]">
                                            02 / CONSTRAINT-SATISFACTION SCHEDULER
                                        </dt>
                                        <dd className="mt-0.5 leading-relaxed text-[#525D6A]">
                                            Penjadwalan sidang atomik bebas bentrok yang memvalidasi slot Pembimbing, 2
                                            Penguji sesuai bidang riset, dan ketersediaan ruangan.
                                        </dd>
                                    </div>
                                    <div className="py-2.5">
                                        <dt className="font-mono text-[11px] font-semibold text-[#005596]">
                                            03 / VERSIONING &amp; LCS LINE DIFF
                                        </dt>
                                        <dd className="mt-0.5 leading-relaxed text-[#525D6A]">
                                            Perbandingan baris perubahan antar-versi draft Bab 1–5 berbasis Longest Common
                                            Subsequence (LCS) beserta catatan evaluasi dosen.
                                        </dd>
                                    </div>
                                    <div className="pt-2.5">
                                        <dt className="font-mono text-[11px] font-semibold text-[#005596]">
                                            04 / STATE MACHINE &amp; AUDIT LOG
                                        </dt>
                                        <dd className="mt-0.5 leading-relaxed text-[#525D6A]">
                                            Validasi transisi siklus status skripsi berbasis PHP Backed Enum dengan jejak
                                            audit yang tidak dapat diubah.
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        </div>

                        {/* Right Column (7 cols): Live Public Corpus Similarity Check */}
                        <div className="lg:col-span-7">
                            <TopicSimilarityCopilot />
                        </div>
                    </div>
                </main>

                <footer className="mt-12 border-t border-[#D5DCE3] bg-white py-4">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-[11px] text-[#525D6A] sm:px-6 lg:px-8">
                        <span>ThesisFlow • School of Computer Science Academic Workflow</span>
                        <span className="font-mono">Laravel 13 · Inertia React · TypeScript</span>
                    </div>
                </footer>
            </div>
        </>
    );
}
