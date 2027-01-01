import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { CheckCircle2, GraduationCap, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import {
    ArchivedThesisData,
    AuthUser,
    ExaminerScheduleItem,
    GlobalMetrics,
    LecturerSummary,
    ThesisData,
} from '@/types/thesis';
import StudentWorkspace from '@/Components/StudentWorkspace';
import LecturerWorkspace from '@/Components/LecturerWorkspace';
import CoordinatorWorkspace from '@/Components/CoordinatorWorkspace';

interface Props {
    researchFields: string[];
    studentThesis: ThesisData | null;
    supervisedTheses: ThesisData[];
    examinerSchedules: ExaminerScheduleItem[];
    allTheses: ThesisData[];
    lecturers: LecturerSummary[];
    archivedTheses: ArchivedThesisData[];
    globalMetrics: GlobalMetrics;
}

export default function Dashboard({
    researchFields,
    studentThesis,
    supervisedTheses,
    examinerSchedules,
    allTheses,
    lecturers,
    archivedTheses,
    globalMetrics,
}: Props) {
    const { auth, flash } = usePage<{
        auth: { user: AuthUser };
        flash: { success?: string | null; error?: string | null };
    }>().props;

    const [switchingRole, setSwitchingRole] = useState<string | null>(null);
    const [resetting, setResetting] = useState(false);

    const user = auth.user;

    const quickSwitchRole = (role: 'student' | 'lecturer' | 'coordinator') => {
        if (user.role === role) return;
        setSwitchingRole(role);
        router.post(
            '/auth/demo-login',
            { role },
            {
                onFinish: () => setSwitchingRole(null),
            },
        );
    };

    const handleResetDemo = () => {
        setResetting(true);
        router.post(
            '/demo/reset',
            {},
            {
                onFinish: () => setResetting(false),
            },
        );
    };

    return (
        <>
            <Head title={`Dashboard ${user.role_label}`} />

            <div className="min-h-screen bg-slate-50">
                {/* Persistent Demo Role Switcher & App Header */}
                <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
                    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
                        <div className="flex items-center gap-3">
                            <Link href="/" className="flex items-center gap-2">
                                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                                    <GraduationCap className="h-4 w-4" />
                                </div>
                                <span className="text-base font-extrabold tracking-tight text-slate-900">
                                    Thesis<span className="text-indigo-600">Flow</span>
                                </span>
                            </Link>

                            <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" />

                            <div className="hidden sm:block">
                                <div className="text-xs font-bold text-slate-900">{user.name}</div>
                                <div className="font-mono text-[11px] text-slate-500">
                                    {user.role_label} • {user.identifier}
                                </div>
                            </div>
                        </div>

                        {/* Instant 1-Click Recruiter Role Switcher */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1">
                                {(
                                    [
                                        { key: 'student', label: 'Mahasiswa' },
                                        { key: 'lecturer', label: 'Dosen' },
                                        { key: 'coordinator', label: 'Kaprodi' },
                                    ] as const
                                ).map((r) => (
                                    <button
                                        key={r.key}
                                        type="button"
                                        disabled={switchingRole !== null}
                                        onClick={() => quickSwitchRole(r.key)}
                                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                                            user.role === r.key
                                                ? 'bg-white text-indigo-700 shadow-2xs'
                                                : 'text-slate-600 hover:text-slate-900'
                                        }`}
                                    >
                                        {switchingRole === r.key ? '...' : r.label}
                                    </button>
                                ))}
                            </div>

                            <button
                                type="button"
                                disabled={resetting}
                                onClick={handleResetDemo}
                                title="Reset database demo ke kondisi awal"
                                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
                            >
                                <RefreshCw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
                                <span className="hidden md:inline">Reset Demo</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => router.post('/auth/logout')}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                            >
                                <LogOut className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Keluar</span>
                            </button>
                        </div>
                    </div>
                </header>

                <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                    {/* Flash Messages */}
                    {flash?.success && (
                        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{flash.success}</span>
                        </div>
                    )}
                    {flash?.error && (
                        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900">
                            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600" />
                            <span>{flash.error}</span>
                        </div>
                    )}

                    {/* Role-Specific Workspace */}
                    {user.role === 'student' && (
                        <StudentWorkspace thesis={studentThesis} researchFields={researchFields} />
                    )}

                    {user.role === 'lecturer' && (
                        <LecturerWorkspace
                            supervisedTheses={supervisedTheses}
                            examinerSchedules={examinerSchedules}
                        />
                    )}

                    {user.role === 'coordinator' && (
                        <CoordinatorWorkspace
                            allTheses={allTheses}
                            lecturers={lecturers}
                            archivedTheses={archivedTheses}
                            globalMetrics={globalMetrics}
                        />
                    )}
                </main>
            </div>
        </>
    );
}
