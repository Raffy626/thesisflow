import React from 'react';

export function ThesisStatusBadge({ status, label }: { status: string; label?: string }) {
    const styles: Record<string, string> = {
        topic_proposed: 'bg-amber-50 text-amber-800 ring-amber-600/20',
        topic_approved: 'bg-sky-50 text-sky-800 ring-sky-600/20',
        in_progress: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
        revision_requested: 'bg-rose-50 text-rose-700 ring-rose-600/20',
        ready_for_defense: 'bg-violet-50 text-violet-700 ring-violet-600/20',
        defense_scheduled: 'bg-cyan-50 text-cyan-800 ring-cyan-600/20',
        completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    };

    const defaultLabels: Record<string, string> = {
        topic_proposed: 'Proposal Diajukan',
        topic_approved: 'Topik Disetujui',
        in_progress: 'Bimbingan Berjalan',
        revision_requested: 'Perlu Revisi',
        ready_for_defense: 'Siap Sidang',
        defense_scheduled: 'Sidang Terjadwal',
        completed: 'Lulus Sidang',
    };

    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                styles[status] ?? 'bg-slate-100 text-slate-700 ring-slate-500/20'
            }`}
        >
            {label ?? defaultLabels[status] ?? status}
        </span>
    );
}

export function SimilarityScoreBadge({ score }: { score: number }) {
    const tone =
        score >= 60
            ? 'bg-rose-50 text-rose-700 ring-rose-600/25'
            : score >= 35
              ? 'bg-amber-50 text-amber-800 ring-amber-600/25'
              : 'bg-emerald-50 text-emerald-700 ring-emerald-600/25';

    const prefix = score >= 60 ? 'Risiko Tinggi' : score >= 35 ? 'Moderat' : 'Aman';

    return (
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tone}`}>
            <span>{score.toFixed(1)}%</span>
            <span className="opacity-75">({prefix})</span>
        </span>
    );
}

export function ReviewStatusBadge({ status }: { status: 'pending' | 'approved' | 'revision_needed' }) {
    const map = {
        pending: { label: 'Menunggu Review', cls: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
        approved: { label: 'ACC Dosen', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
        revision_needed: { label: 'Revisi Diminta', cls: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
    };
    const item = map[status] ?? map.pending;
    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${item.cls}`}>
            {item.label}
        </span>
    );
}
