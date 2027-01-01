import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Check, ExternalLink, FileDiff, RotateCcw } from 'lucide-react';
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
            <div className="rounded-[6px] border border-dashed border-[#C5CED8] bg-white p-8 text-center">
                <p className="text-xs font-semibold text-[#181916]">Belum terdapat riwayat unggahan bab.</p>
                <p className="mt-1 text-xs text-[#525D6A]">
                    Unggah naskah Bab 1–5 untuk mencatat versi revisi dan melihat perbandingan perubahan baris (LCS
                    Diff).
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
                    <div key={rev.id} className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E9EE] bg-[#F8FAFC] px-4 py-2.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <span className="rounded-[4px] bg-[#0B2545] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                                    BAB {rev.chapter_number} · REV {rev.version_number}
                                </span>
                                <ReviewStatusBadge status={rev.review_status} />
                                <span className="font-mono text-[11px] text-[#525D6A]">{rev.created_at}</span>
                            </div>

                            <div className="flex items-center gap-2">
                                {diff && (
                                    <button
                                        type="button"
                                        onClick={() => toggleDiff(rev.id)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#005596]/30 bg-[#F0F7FC] px-2.5 py-1 text-[11px] font-semibold text-[#005596] transition hover:bg-[#E1F0FA]"
                                    >
                                        <FileDiff className="h-3.5 w-3.5" />
                                        {showDiff
                                            ? 'Tutup Perbandingan'
                                            : `Bandingkan v${rev.version_number - 1} → v${rev.version_number}`}
                                        <span className="ml-1 font-mono text-[#165B37]">+{diff.added_count}</span>
                                        <span className="font-mono text-[#991B1B]">-{diff.removed_count}</span>
                                    </button>
                                )}

                                {rev.document_url && (
                                    <a
                                        href={rev.document_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 rounded-[4px] border border-[#C5CED8] bg-white px-2 py-1 text-[11px] font-medium text-[#525D6A] hover:border-[#005596] hover:text-[#005596]"
                                    >
                                        Berkas <ExternalLink className="h-3 w-3" />
                                    </a>
                                )}
                            </div>
                        </div>

                        <div className="space-y-3.5 p-4">
                            {rev.student_notes && (
                                <div className="rounded-[4px] border border-[#E5E9EE] bg-[#F8FAFC] px-3 py-2 text-xs text-[#181916]">
                                    <span className="font-semibold text-[#0B2545]">Keterangan Mahasiswa: </span>
                                    {rev.student_notes}
                                </div>
                            )}

                            {showDiff && diff ? (
                                <div className="overflow-hidden rounded-[5px] border border-[#D5DCE3]">
                                    <div className="flex items-center justify-between border-b border-[#D5DCE3] bg-[#ECEFF3] px-3 py-1.5 font-mono text-[11px] text-[#181916]">
                                        <span>
                                            Perbandingan Baris LCS (Versi {rev.version_number - 1} → Versi{' '}
                                            {rev.version_number})
                                        </span>
                                        <div className="flex gap-3">
                                            <span className="font-semibold text-[#165B37]">
                                                +{diff.added_count} penambahan
                                            </span>
                                            <span className="font-semibold text-[#991B1B]">
                                                -{diff.removed_count} penghapusan
                                            </span>
                                        </div>
                                    </div>
                                    <div className="max-h-72 overflow-y-auto divide-y divide-[#ECEFF3] bg-[#FAFBFD] font-mono text-xs">
                                        {diff.lines.map((line, idx) => {
                                            const rowStyle =
                                                line.type === 'added'
                                                    ? 'border-l-3 border-l-[#1F7A4C] bg-[#EDF8F1] text-[#14532D]'
                                                    : line.type === 'removed'
                                                      ? 'border-l-3 border-l-[#C93B2B] bg-[#FDF1F0] text-[#7F1D1D] line-through opacity-80'
                                                      : 'border-l-3 border-l-transparent text-[#333D47]';
                                            const prefix =
                                                line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ';

                                            return (
                                                <div key={idx} className={`flex gap-2 px-2.5 py-1 ${rowStyle}`}>
                                                    <span className="w-6 shrink-0 text-right text-[#7A8694] select-none">
                                                        {line.old_line ?? '·'}
                                                    </span>
                                                    <span className="w-6 shrink-0 text-right text-[#7A8694] select-none">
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
                                <pre className="max-h-56 overflow-y-auto rounded-[5px] border border-[#D5DCE3] bg-[#FAFBFD] p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-[#181916]">
                                    {rev.content_text}
                                </pre>
                            )}

                            {rev.lecturer_feedback && (
                                <div
                                    className={`rounded-[5px] border border-l-4 p-3 text-xs ${
                                        rev.review_status === 'approved'
                                            ? 'border-[#1F7A4C]/30 border-l-[#1F7A4C] bg-[#F4FAF6] text-[#181916]'
                                            : 'border-[#C93B2B]/30 border-l-[#C93B2B] bg-[#FDF6F5] text-[#181916]'
                                    }`}
                                >
                                    <div className="font-bold text-[#0B2545]">
                                        Evaluasi Dosen Pembimbing ({rev.reviewer_name ?? 'Pembimbing'} ·{' '}
                                        {rev.reviewed_at})
                                    </div>
                                    <p className="mt-1 leading-relaxed text-[#333D47]">{rev.lecturer_feedback}</p>
                                </div>
                            )}

                            {canReview && rev.review_status === 'pending' && (
                                <div className="rounded-[5px] border border-[#D5DCE3] bg-[#F8FAFC] p-4">
                                    <label className="block text-xs font-bold text-[#0B2545]">
                                        Catatan Evaluasi Dosen Pembimbing
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={feedbackMap[rev.id] ?? ''}
                                        onChange={(e) =>
                                            setFeedbackMap((prev) => ({ ...prev, [rev.id]: e.target.value }))
                                        }
                                        placeholder="Tuliskan arahan perbaikan atau catatan persetujuan bab..."
                                        className="mt-1.5 w-full rounded-[5px] border border-[#C5CED8] bg-white px-3 py-2 text-xs text-[#181916] focus:border-[#005596] focus:outline-none"
                                    />

                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#181916]">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(readyDefenseMap[rev.id])}
                                                onChange={(e) =>
                                                    setReadyDefenseMap((prev) => ({
                                                        ...prev,
                                                        [rev.id]: e.target.checked,
                                                    }))
                                                }
                                                className="rounded-[3px] border-[#C5CED8] text-[#005596] focus:ring-[#005596]"
                                            />
                                            <span>
                                                Tetapkan status <strong>Siap Sidang Skripsi (ACC Akhir)</strong>
                                            </span>
                                        </label>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                disabled={submittingId === rev.id}
                                                onClick={() => submitReview(rev.id, 'revision_needed')}
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] border border-[#C93B2B]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B] transition hover:bg-[#FDF3F2] disabled:opacity-50"
                                            >
                                                <RotateCcw className="h-3.5 w-3.5" />
                                                Kembalikan untuk Revisi
                                            </button>
                                            <button
                                                type="button"
                                                disabled={submittingId === rev.id}
                                                onClick={() => submitReview(rev.id, 'approved')}
                                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[5px] bg-[#005596] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0B2545] disabled:opacity-50"
                                            >
                                                <Check className="h-3.5 w-3.5" />
                                                Setujui Bab {rev.chapter_number}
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
