import React from 'react';

export function ThesisStatusBadge({ status, label }: { status: string; label?: string }) {
    const config: Record<string, { box: string; dot: string; text: string }> = {
        topic_proposed: {
            box: 'border-[#E27F2D]/40 bg-[#FFF8F1] text-[#9A4D0C]',
            dot: 'bg-[#E27F2D]',
            text: 'Proposal Diajukan',
        },
        topic_approved: {
            box: 'border-[#008ED6]/35 bg-[#F0F8FE] text-[#005596]',
            dot: 'bg-[#008ED6]',
            text: 'Topik Disetujui',
        },
        in_progress: {
            box: 'border-[#005596]/30 bg-[#F2F6FA] text-[#0B2545]',
            dot: 'bg-[#005596]',
            text: 'Bimbingan Berjalan',
        },
        revision_requested: {
            box: 'border-[#C93B2B]/35 bg-[#FDF3F2] text-[#991B1B]',
            dot: 'bg-[#C93B2B]',
            text: 'Perlu Revisi',
        },
        ready_for_defense: {
            box: 'border-[#005596]/40 bg-[#EBF4FC] text-[#004175]',
            dot: 'bg-[#005596]',
            text: 'Siap Sidang',
        },
        defense_scheduled: {
            box: 'border-[#008ED6]/45 bg-[#EBF7FD] text-[#005A8D]',
            dot: 'bg-[#008ED6]',
            text: 'Sidang Terjadwal',
        },
        completed: {
            box: 'border-[#1F7A4C]/35 bg-[#F1F9F4] text-[#165B37]',
            dot: 'bg-[#1F7A4C]',
            text: 'Lulus Sidang',
        },
    };

    const current = config[status] ?? {
        box: 'border-[#D5DCE3] bg-[#F4F6F8] text-[#525D6A]',
        dot: 'bg-[#525D6A]',
        text: status,
    };

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold tracking-tight ${current.box}`}
        >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-[1px] ${current.dot}`} />
            {label ?? current.text}
        </span>
    );
}

export function SimilarityScoreBadge({ score }: { score: number }) {
    const tone =
        score >= 60
            ? 'border-[#C93B2B]/35 bg-[#FDF3F2] text-[#991B1B]'
            : score >= 35
              ? 'border-[#E27F2D]/40 bg-[#FFF8F1] text-[#9A4D0C]'
              : 'border-[#1F7A4C]/30 bg-[#F1F9F4] text-[#165B37]';

    const label = score >= 60 ? 'Tinggi' : score >= 35 ? 'Moderat' : 'Aman';

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${tone}`}
        >
            <span>{score.toFixed(1)}%</span>
            <span className="font-sans text-[10px] opacity-80">· {label}</span>
        </span>
    );
}

export function ReviewStatusBadge({ status }: { status: 'pending' | 'approved' | 'revision_needed' }) {
    const map = {
        pending: {
            label: 'Menunggu Evaluasi',
            cls: 'border-[#E27F2D]/40 bg-[#FFF8F1] text-[#9A4D0C]',
        },
        approved: {
            label: 'Disetujui (ACC)',
            cls: 'border-[#1F7A4C]/35 bg-[#F1F9F4] text-[#165B37]',
        },
        revision_needed: {
            label: 'Perlu Revisi',
            cls: 'border-[#C93B2B]/35 bg-[#FDF3F2] text-[#991B1B]',
        },
    };
    const item = map[status] ?? map.pending;
    return (
        <span className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold ${item.cls}`}>
            {item.label}
        </span>
    );
}
