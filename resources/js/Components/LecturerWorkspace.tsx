import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Award, Calendar, CheckCircle2, ClipboardCheck, Clock, GraduationCap, Users } from 'lucide-react';
import { ExaminerScheduleItem, ThesisData } from '@/types/thesis';
import { SimilarityScoreBadge, ThesisStatusBadge } from './StatusBadge';
import RevisionDiffViewer from './RevisionDiffViewer';

interface Props {
    supervisedTheses: ThesisData[];
    examinerSchedules: ExaminerScheduleItem[];
}

export default function LecturerWorkspace({ supervisedTheses, examinerSchedules }: Props) {
    const [selectedThesisId, setSelectedThesisId] = useState<number | null>(
        supervisedTheses[0]?.id ?? null,
    );
    const [scoreInputs, setScoreInputs] = useState<Record<number, string>>({});

    const selectedThesis =
        supervisedTheses.find((t) => t.id === selectedThesisId) ?? supervisedTheses[0] ?? null;

    const pendingRevisionsCount = supervisedTheses.reduce(
        (acc, t) => acc + t.revisions.filter((r) => r.review_status === 'pending').length,
        0,
    );

    const verifyGuidance = (logId: number) => {
        router.post(`/guidance-logs/${logId}/verify`, {}, { preserveScroll: true });
    };

    const submitFinalScore = (scheduleId: number) => {
        const val = parseFloat(scoreInputs[scheduleId] || '88.5');
        if (Number.isNaN(val) || val < 50 || val > 100) return;

        router.post(
            `/defenses/${scheduleId}/complete`,
            { final_score: val },
            { preserveScroll: true },
        );
    };

    return (
        <div className="space-y-6">
            {/* Lecturer KPI Strip */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                        <span>Mahasiswa Bimbingan</span>
                        <Users className="h-4 w-4 text-indigo-600" />
                    </div>
                    <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
                        {supervisedTheses.length}
                    </div>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
                    <div className="flex items-center justify-between text-xs font-semibold text-amber-800">
                        <span>Draft Menunggu Review</span>
                        <Clock className="h-4 w-4 text-amber-600" />
                    </div>
                    <div className="mt-2 font-mono text-2xl font-extrabold text-amber-900">
                        {pendingRevisionsCount}
                    </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                        <span>Jadwal Sidang & Menguji</span>
                        <Calendar className="h-4 w-4 text-cyan-600" />
                    </div>
                    <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
                        {examinerSchedules.length}
                    </div>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 shadow-xs">
                    <div className="flex items-center justify-between text-xs font-semibold text-emerald-800">
                        <span>Bimbingan Lulus</span>
                        <GraduationCap className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="mt-2 font-mono text-2xl font-extrabold text-emerald-900">
                        {supervisedTheses.filter((t) => t.status === 'completed').length}
                    </div>
                </div>
            </div>

            {/* Split-pane Supervisee Review Console */}
            <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-4">
                    <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                        Daftar Mahasiswa Bimbingan
                    </h3>
                    {supervisedTheses.map((item) => {
                        const isSelected = selectedThesis?.id === item.id;
                        const pendingCount = item.revisions.filter((r) => r.review_status === 'pending').length;

                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setSelectedThesisId(item.id)}
                                className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition ${
                                    isSelected
                                        ? 'border-indigo-600 bg-indigo-50/40 ring-2 ring-indigo-600/15'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-sm font-bold text-slate-900">{item.student.name}</span>
                                    {pendingCount > 0 && (
                                        <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                                            {pendingCount} Draft Baru
                                        </span>
                                    )}
                                </div>
                                <div className="mt-0.5 font-mono text-[11px] text-slate-500">
                                    NIM {item.student.identifier} • Bab {item.current_chapter}/5
                                </div>
                                <p className="mt-2 line-clamp-2 text-xs font-medium text-slate-700">{item.title}</p>
                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <ThesisStatusBadge status={item.status} label={item.status_label} />
                                    <SimilarityScoreBadge score={item.similarity_score} />
                                </div>
                            </button>
                        );
                    })}
                </div>

                <div className="space-y-6 lg:col-span-8">
                    {selectedThesis ? (
                        <>
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <span className="font-mono text-xs text-indigo-600">
                                            {selectedThesis.student.name} ({selectedThesis.student.identifier})
                                        </span>
                                        <h3 className="mt-1 text-lg font-bold text-slate-900">
                                            {selectedThesis.title}
                                        </h3>
                                    </div>
                                    <ThesisStatusBadge
                                        status={selectedThesis.status}
                                        label={selectedThesis.status_label}
                                    />
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                                    {selectedThesis.abstract}
                                </p>

                                {/* Unverified Guidance Logs Quick Approval */}
                                {selectedThesis.guidance_logs.some((g) => !g.is_verified) && (
                                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
                                        <div className="text-xs font-bold text-amber-900">
                                            Log Bimbingan Menunggu Verifikasi Dosen:
                                        </div>
                                        <div className="mt-2 space-y-2">
                                            {selectedThesis.guidance_logs
                                                .filter((g) => !g.is_verified)
                                                .map((log) => (
                                                    <div
                                                        key={log.id}
                                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs shadow-2xs"
                                                    >
                                                        <div>
                                                            <span className="font-mono font-semibold text-slate-700">
                                                                {log.meeting_date_formatted}
                                                            </span>{' '}
                                                            — <strong>{log.topic_discussed}</strong>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => verifyGuidance(log.id)}
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                                                        >
                                                            <ClipboardCheck className="h-3.5 w-3.5" />
                                                            Verifikasi Log
                                                        </button>
                                                    </div>
                                                ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <RevisionDiffViewer revisions={selectedThesis.revisions} canReview={true} />
                        </>
                    ) : null}
                </div>
            </div>

            {/* Examiner & Supervisor Defense Schedule Table */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900">
                    Jadwal Menguji & Pengesahan Nilai Sidang Skripsi
                </h3>
                <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                            <tr>
                                <th className="pb-2.5">Mahasiswa & Judul</th>
                                <th className="pb-2.5">Peran</th>
                                <th className="pb-2.5">Jadwal & Ruangan</th>
                                <th className="pb-2.5 text-right">Penilaian Akhir</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {examinerSchedules.map((sched) => (
                                <tr key={sched.id}>
                                    <td className="py-3 pr-4">
                                        <div className="font-bold text-slate-900">
                                            {sched.student_name}{' '}
                                            <span className="font-mono font-normal text-slate-500">
                                                ({sched.student_nim})
                                            </span>
                                        </div>
                                        <div className="mt-0.5 max-w-md truncate text-slate-600">
                                            {sched.thesis_title}
                                        </div>
                                    </td>
                                    <td className="py-3 pr-4">
                                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
                                            {sched.role_in_defense}
                                        </span>
                                    </td>
                                    <td className="py-3 pr-4 font-mono text-slate-700">
                                        <div>
                                            {sched.scheduled_date} • {sched.start_time}–{sched.end_time}
                                        </div>
                                        <div className="text-[11px] text-slate-500">
                                            {sched.room_code} ({sched.room_campus})
                                        </div>
                                    </td>
                                    <td className="py-3 text-right">
                                        {sched.status === 'completed' ? (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-mono font-bold text-emerald-700">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                {sched.final_score} ({sched.grade_letter})
                                            </span>
                                        ) : (
                                            <div className="inline-flex items-center gap-1.5">
                                                <input
                                                    type="number"
                                                    min={50}
                                                    max={100}
                                                    step={0.5}
                                                    value={scoreInputs[sched.id] ?? '90'}
                                                    onChange={(e) =>
                                                        setScoreInputs((prev) => ({
                                                            ...prev,
                                                            [sched.id]: e.target.value,
                                                        }))
                                                    }
                                                    className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-right font-mono text-xs"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => submitFinalScore(sched.id)}
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                                                >
                                                    <Award className="h-3.5 w-3.5" />
                                                    Sahkan Lulus
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
