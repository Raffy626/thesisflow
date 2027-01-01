import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { ExaminerScheduleItem, ThesisData } from '@/types/thesis';
import { SimilarityScoreBadge, ThesisStatusBadge } from './StatusBadge';
import RevisionDiffViewer from './RevisionDiffViewer';

interface Props {
    supervisedTheses: ThesisData[];
    examinerSchedules: ExaminerScheduleItem[];
}

export default function LecturerWorkspace({ supervisedTheses, examinerSchedules }: Props) {
    const [selectedThesisId, setSelectedThesisId] = useState<number | null>(supervisedTheses[0]?.id ?? null);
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

        router.post(`/defenses/${scheduleId}/complete`, { final_score: val }, { preserveScroll: true });
    };

    return (
        <div className="space-y-6">
            {/* Unified Architectural Metrics Ledger (Zero Pastel Rainbow Boxes) */}
            <div className="grid grid-cols-2 divide-x divide-y divide-[#D5DCE3] overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white lg:grid-cols-4 lg:divide-y-0">
                <div className="p-4">
                    <div className="font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        Mahasiswa Bimbingan
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B2545]">
                        {supervisedTheses.length}
                    </div>
                </div>
                <div className="p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        <span className="h-2 w-2 rounded-[1px] bg-[#E27F2D]" />
                        Naskah Menunggu Evaluasi
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181916]">
                        {pendingRevisionsCount}
                    </div>
                </div>
                <div className="p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        <span className="h-2 w-2 rounded-[1px] bg-[#008ED6]" />
                        Penugasan Sidang
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181916]">
                        {examinerSchedules.length}
                    </div>
                </div>
                <div className="p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        <span className="h-2 w-2 rounded-[1px] bg-[#1F7A4C]" />
                        Bimbingan Lulus
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181916]">
                        {supervisedTheses.filter((t) => t.status === 'completed').length}
                    </div>
                </div>
            </div>

            {/* Split-Pane Supervisee Evaluation Console */}
            <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-2.5 lg:col-span-4">
                    <div className="font-mono text-[11px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        Daftar Mahasiswa Bimbingan ({supervisedTheses.length})
                    </div>

                    <div className="divide-y divide-[#E5E9EE] overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                        {supervisedTheses.map((item) => {
                            const isSelected = selectedThesis?.id === item.id;
                            const pendingCount = item.revisions.filter((r) => r.review_status === 'pending').length;

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setSelectedThesisId(item.id)}
                                    className={`w-full cursor-pointer border-l-3 p-4 text-left transition ${
                                        isSelected
                                            ? 'border-l-[#E27F2D] bg-[#F8FAFC]'
                                            : 'border-l-transparent bg-white hover:bg-[#FAFBFD]'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-[#0B2545]">{item.student.name}</span>
                                        {pendingCount > 0 && (
                                            <span className="rounded-[3px] bg-[#E27F2D] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                                                {pendingCount} BARU
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-0.5 font-mono text-[11px] text-[#525D6A]">
                                        NIM {item.student.identifier} · Bab {item.current_chapter}/5
                                    </div>
                                    <p className="mt-1.5 line-clamp-2 font-serif text-xs font-semibold text-[#181916]">
                                        {item.title}
                                    </p>
                                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                        <ThesisStatusBadge status={item.status} label={item.status_label} />
                                        <SimilarityScoreBadge score={item.similarity_score} />
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="space-y-5 lg:col-span-8">
                    {selectedThesis ? (
                        <>
                            <div className="rounded-[6px] border border-[#D5DCE3] border-t-3 border-t-[#005596] bg-white p-5">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div>
                                        <div className="font-mono text-xs text-[#005596]">
                                            {selectedThesis.student.name} · NIM {selectedThesis.student.identifier}
                                        </div>
                                        <h3 className="mt-1 font-serif text-lg font-bold text-[#0B2545]">
                                            {selectedThesis.title}
                                        </h3>
                                    </div>
                                    <ThesisStatusBadge
                                        status={selectedThesis.status}
                                        label={selectedThesis.status_label}
                                    />
                                </div>
                                <p className="mt-2 text-xs leading-relaxed text-[#525D6A]">{selectedThesis.abstract}</p>

                                {selectedThesis.guidance_logs.some((g) => !g.is_verified) && (
                                    <div className="mt-4 rounded-[5px] border border-[#E27F2D]/40 border-l-4 border-l-[#E27F2D] bg-[#FFFDF9] p-3.5">
                                        <div className="text-xs font-bold text-[#0B2545]">
                                            Permohonan Verifikasi Buku Bimbingan
                                        </div>
                                        <div className="mt-2 divide-y divide-[#ECEFF3]">
                                            {selectedThesis.guidance_logs
                                                .filter((g) => !g.is_verified)
                                                .map((log) => (
                                                    <div
                                                        key={log.id}
                                                        className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                                                    >
                                                        <div>
                                                            <span className="font-mono font-semibold text-[#525D6A]">
                                                                {log.meeting_date_formatted}
                                                            </span>{' '}
                                                            — <strong className="text-[#181916]">{log.topic_discussed}</strong>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => verifyGuidance(log.id)}
                                                            className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] bg-[#005596] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0B2545]"
                                                        >
                                                            <Check className="h-3 w-3" />
                                                            Sahkan Sesi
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

            {/* Defense Schedule & Grading Table */}
            <div className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                <div className="border-b border-[#D5DCE3] bg-[#F8FAFC] px-5 py-3">
                    <h3 className="font-serif text-base font-bold text-[#0B2545]">
                        Jadwal Sidang &amp; Pengesahan Nilai Akhir
                    </h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="border-b border-[#D5DCE3] bg-[#FAFBFD] font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                            <tr>
                                <th className="px-5 py-2.5">Mahasiswa &amp; Judul Skripsi</th>
                                <th className="px-5 py-2.5">Penugasan</th>
                                <th className="px-5 py-2.5">Waktu &amp; Ruangan</th>
                                <th className="px-5 py-2.5 text-right">Berita Acara Nilai</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEFF3]">
                            {examinerSchedules.map((sched) => (
                                <tr key={sched.id}>
                                    <td className="px-5 py-3.5">
                                        <div className="font-bold text-[#0B2545]">
                                            {sched.student_name}{' '}
                                            <span className="font-mono font-normal text-[#525D6A]">
                                                ({sched.student_nim})
                                            </span>
                                        </div>
                                        <div className="mt-0.5 max-w-md truncate font-serif text-[#181916]">
                                            {sched.thesis_title}
                                        </div>
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <span className="rounded-[4px] border border-[#D5DCE3] bg-[#F4F6F8] px-2 py-0.5 font-medium text-[#0B2545]">
                                            {sched.role_in_defense}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3.5 font-mono text-[#181916]">
                                        <div>
                                            {sched.scheduled_date} · {sched.start_time}–{sched.end_time}
                                        </div>
                                        <div className="text-[11px] text-[#525D6A]">
                                            {sched.room_code} ({sched.room_campus})
                                        </div>
                                    </td>
                                    <td className="px-5 py-3.5 text-right">
                                        {sched.status === 'completed' ? (
                                            <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#1F7A4C]/35 bg-[#F1F9F4] px-2.5 py-1 font-mono font-bold text-[#165B37]">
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
                                                    className="w-16 rounded-[4px] border border-[#C5CED8] px-2 py-1 text-right font-mono text-xs"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => submitFinalScore(sched.id)}
                                                    className="cursor-pointer rounded-[4px] bg-[#005596] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0B2545]"
                                                >
                                                    Sahkan Nilai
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
