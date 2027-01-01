import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Check, ExternalLink, FileDiff, GitCommitHorizontal, MessageSquareWarning } from 'lucide-react';
import { RevisionData } from '@/types/thesis';
import { ReviewStatusBadge } from './StatusBadge';

interface Props {
    revisions: RevisionData[];
    canReview?: boolean;
}

export default function RevisionDiffViewer({ revisions, canReview = false }: Props) {
    const [expandedDiffIds, setExpandedDiffIds] = useState<Record<number, boolean>>(() => {
        const firstWithDiff = revisions.find((r) => r.diff_from_previous !== null);
        return firstWithDiff ? { [firstWithDiff.id]: true } : {};
    });

    const [feedbackMap, setFeedbackMap] = useState<Record<number, string>>({});
    const [readyDefenseMap, setReadyDefenseMap] = useState<Record<number, boolean>>({});
    const [submittingId, setSubmittingId] = useState<number | null>(null);

    const toggleDiff = (id: number) => {
        setExpandedDiffIds((prev) => ({ ...prev, [id]: !prev[id] }));
    };

    const submitReview = (revisionId: number, decision: 'approved' | 'revision_needed') => {
        const feedback =
            (feedbackMap[revisionId] ?? '').trim() ||
            (decision === 'approved'
                ? 'Substansi metodologi dan penulisan sudah sesuai standar akademik. Silakan lanjutkan.'
                : 'Mohon perbaiki ketajaman analisis dan lengkapi referensi pendukung pada sub-bab terkait.');

        setSubmittingId(revisionId);
        router.post(
            `/revisions/${revisionId}/review`,
            {
                decision,
                lecturer_feedback: feedback,
                mark_ready_for_defense: decision === 'approved' ? Boolean(readyDefenseMap[revisionId]) : false,
            },
            {
                preserveScroll: true,
                onFinish: () => setSubmittingId(null),
            },
        );
    };

    if (revisions.length === 0) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <p className="text-sm font-medium text-slate-600">Belum ada riwayat unggahan revisi bab.</p>
                <p className="mt-1 text-xs text-slate-500">
                    Unggah draft Bab 1–5 untuk melacak histori versi dan LCS diff perubahan teks secara otomatis.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {revisions.map((rev) => {
                const showDiff = Boolean(expandedDiffIds[rev.id]);
                const diff = rev.diff_from_previous;

                return (
                    <div key={rev.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 font-mono text-xs font-bold text-white">
                                    <GitCommitHorizontal className="h-3.5 w-3.5" />
                                    BAB {rev.chapter_number} • v{rev.version_number}
                                </span>
                                <ReviewStatusBadge status={rev.review_status} />
                                <span className="text-xs text-slate-500">{rev.created_at}</span>
                            </div>

                            <div className="flex items-center gap-2">
                                {diff && (
                                    <button
                                        type="button"
                                        onClick={() => toggleDiff(rev.id)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                                    >
                                        <FileDiff className="h-3.5 w-3.5" />
                                        {showDiff ? 'Tutup LCS Diff' : `Lihat Diff v${rev.version_number - 1}→v${rev.version_number}`}
                                        <span className="ml-1 font-mono text-[11px] text-emerald-700">+{diff.added_count}</span>
                                        <span className="font-mono text-[11px] text-rose-700">-{diff.removed_count}</span>
                                    </button>
                                )}

                                {rev.document_url && (
                                    <a
                                        href={rev.document_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-indigo-600"
                                    >
                                        PDF <ExternalLink className="h-3 w-3" />
                                    </a>
                                )}
                            </div>
                        </div>

                        <div className="space-y-4 p-5">
                            {rev.student_notes && (
                                <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
                                    <span className="font-semibold text-slate-900">Catatan Mahasiswa: </span>
                                    {rev.student_notes}
                                </div>
                            )}

                            {showDiff && diff ? (
                                <div className="overflow-hidden rounded-xl border border-slate-200">
                                    <div className="flex items-center justify-between bg-slate-900 px-3.5 py-2 font-mono text-[11px] text-slate-300">
                                        <span>
                                            LCS Line Diff (v{rev.version_number - 1} → v{rev.version_number})
                                        </span>
                                        <div className="flex gap-3">
                                            <span className="text-emerald-400">+{diff.added_count} baris ditambah</span>
                                            <span className="text-rose-400">-{diff.removed_count} baris dihapus</span>
                                        </div>
                                    </div>
                                    <div className="max-h-72 overflow-y-auto bg-slate-950 p-2 font-mono text-xs">
                                        {diff.lines.map((line, idx) => {
                                            const rowStyle =
                                                line.type === 'added'
                                                    ? 'bg-emerald-950/70 text-emerald-200'
                                                    : line.type === 'removed'
                                                      ? 'bg-rose-950/70 text-rose-200 line-through opacity-85'
                                                      : 'text-slate-300';
                                            const prefix =
                                                line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';

                                            return (
                                                <div key={idx} className={`flex gap-2 rounded px-2 py-0.5 ${rowStyle}`}>
                                                    <span className="w-6 shrink-0 text-right text-slate-500 select-none">
                                                        {line.old_line ?? '·'}
                                                    </span>
                                                    <span className="w-6 shrink-0 text-right text-slate-500 select-none">
                                                        {line.new_line ?? '·'}
                                                    </span>
                                                    <span className="w-3 shrink-0 font-bold select-none">{prefix}</span>
                                                    <span className="whitespace-pre-wrap">{line.text}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : (
                                <pre className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-800">
                                    {rev.content_text}
                                </pre>
                            )}

                            {rev.lecturer_feedback && (
                                <div
                                    className={`rounded-xl border p-3.5 text-xs ${
                                        rev.review_status === 'approved'
                                            ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                                            : 'border-rose-200 bg-rose-50/60 text-rose-950'
                                    }`}
                                >
                                    <div className="font-bold">
                                        Feedback Dosen ({rev.reviewer_name ?? 'Pembimbing'} • {rev.reviewed_at}):
                                    </div>
                                    <p className="mt-1 leading-relaxed">{rev.lecturer_feedback}</p>
                                </div>
                            )}

                            {canReview && rev.review_status === 'pending' && (
                                <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
                                    <label className="block text-xs font-bold text-slate-800">
                                        Berikan Evaluasi & Inline Feedback Dosen Pembimbing
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={feedbackMap[rev.id] ?? ''}
                                        onChange={(e) =>
                                            setFeedbackMap((prev) => ({ ...prev, [rev.id]: e.target.value }))
                                        }
                                        placeholder="Tulis catatan evaluasi metodologi, sitasi, atau persetujuan bab..."
                                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                                    />

                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(readyDefenseMap[rev.id])}
                                                onChange={(e) =>
                                                    setReadyDefenseMap((prev) => ({
                                                        ...prev,
                                                        [rev.id]: e.target.checked,
                                                    }))
                                                }
                                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                            />
                                            Sekaligus nyatakan Mahasiswa <strong>Siap Sidang Skripsi (ACC Final)</strong>
                                        </label>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={submittingId === rev.id}
                                                onClick={() => submitReview(rev.id, 'revision_needed')}
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                                            >
                                                <MessageSquareWarning className="h-3.5 w-3.5" />
                                                Minta Revisi
                                            </button>
                                            <button
                                                type="button"
                                                disabled={submittingId === rev.id}
                                                onClick={() => submitReview(rev.id, 'approved')}
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
                                            >
                                                <Check className="h-3.5 w-3.5" />
                                                ACC Draft Bab {rev.chapter_number}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
