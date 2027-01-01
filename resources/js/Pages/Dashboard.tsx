import React, { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, LogOut, RotateCcw } from 'lucide-react';
import {
    ArchivedThesisData,
    AuthUser,
    ExaminerScheduleItem,
    GlobalMetrics,
    LecturerSummary,
    ThesisData,
} from '@/types/thesis';
import { BinusBrandLockup, BinusRibbonBar } from '@/Components/BinusBrand';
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
            <Head title={user.role_label} />

            <div className="min-h-screen bg-[#F4F6F8] text-[#181916]">
                <div className="sticky top-0 z-30">
                    <BinusRibbonBar />

                    {/* Top BINUS Navy Institutional Header */}
                    <header className="border-b border-[#071930] bg-[#0B2545] text-white">
                        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
                            <Link href="/" className="focus:outline-none">
                                <BinusBrandLockup inverted />
                            </Link>

                            <div className="flex flex-wrap items-center gap-2.5">
                                {/* Role Switcher Segmented Control */}
                                <div className="flex items-center rounded-[5px] border border-white/15 bg-[#071A33] p-0.5 text-xs">
                                    <span className="hidden px-2 font-mono text-[10px] tracking-wider text-slate-400 uppercase md:inline">
                                        Peran:
                                    </span>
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
                                            className={`cursor-pointer rounded-[4px] px-2.5 py-1 text-xs font-semibold transition ${
                                                user.role === r.key
                                                    ? 'bg-[#E27F2D] text-white'
                                                    : 'text-slate-300 hover:text-white'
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
                                    title="Kembalikan data demo ke kondisi awal"
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-white/15 bg-[#123159] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-[#194073]"
                                >
                                    <RotateCcw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} />
                                    <span className="hidden sm:inline">Reset Data</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => router.post('/auth/logout')}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-white/15 bg-transparent px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-[#C93B2B] hover:bg-[#C93B2B] hover:text-white"
                                >
                                    <LogOut className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">Keluar</span>
                                </button>
                            </div>
                        </div>
                    </header>

                    {/* Academic User Context Sub-Header */}
                    <div className="border-b border-[#D5DCE3] bg-white">
                        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
                            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <span className="font-serif text-base font-bold text-[#0B2545]">{user.name}</span>
                                <span className="font-mono text-xs text-[#525D6A]">
                                    {user.role === 'student' ? 'NIM' : 'NIDN'} {user.identifier}
                                </span>
                                <span className="hidden text-xs text-[#D5DCE3] sm:inline">|</span>
                                <span className="text-xs font-medium text-[#005596]">{user.role_label}</span>
                            </div>

                            <div className="text-xs text-[#525D6A]">
                                Program Studi <strong className="font-semibold text-[#181916]">{user.department}</strong>
                                {user.specialization ? ` • ${user.specialization}` : ''}
                            </div>
                        </div>
                    </div>
                </div>

                <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                    {/* Crisp Institutional Notification Banner */}
                    {flash?.success && (
                        <div className="mb-5 flex items-center gap-2.5 rounded-[5px] border border-[#1F7A4C]/30 border-l-4 border-l-[#1F7A4C] bg-white px-4 py-2.5 text-xs font-medium text-[#181916]">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1F7A4C]" />
                            <span>{flash.success}</span>
                        </div>
                    )}
                    {flash?.error && (
                        <div className="mb-5 flex items-center gap-2.5 rounded-[5px] border border-[#C93B2B]/30 border-l-4 border-l-[#C93B2B] bg-white px-4 py-2.5 text-xs font-medium text-[#181916]">
                            <AlertCircle className="h-4 w-4 shrink-0 text-[#C93B2B]" />
                            <span>{flash.error}</span>
                        </div>
                    )}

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
