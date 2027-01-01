import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { AlertTriangle, Calendar, Check, RotateCcw } from 'lucide-react';
import { ArchivedThesisData, GlobalMetrics, LecturerSummary, ThesisData } from '@/types/thesis';
import { SimilarityScoreBadge, ThesisStatusBadge } from './StatusBadge';
import TopicSimilarityCopilot from './TopicSimilarityCopilot';

interface Props {
    allTheses: ThesisData[];
    lecturers: LecturerSummary[];
    archivedTheses: ArchivedThesisData[];
    globalMetrics: GlobalMetrics;
}

export default function CoordinatorWorkspace({
    allTheses,
    lecturers,
    archivedTheses,
    globalMetrics,
}: Props) {
    const [activeTab, setActiveTab] = useState<'proposals' | 'scheduler' | 'directory' | 'archives'>('proposals');
    const [selectedSupervisors, setSelectedSupervisors] = useState<Record<number, number>>(() => {
        const defaults: Record<number, number> = {};
        for (const t of allTheses) {
            const matched =
                lecturers.find((l) => l.specialization === t.research_field && l.active_count < l.max_supervisees) ??
                lecturers[0];
            if (matched) defaults[t.id] = matched.id;
        }
        return defaults;
    });
    const [processingKey, setProcessingKey] = useState<string | null>(null);

    const proposedTheses = allTheses.filter((t) => t.status === 'topic_proposed');
    const readyForDefense = allTheses.filter((t) => t.status === 'ready_for_defense');
    const scheduledOrCompleted = allTheses.filter((t) => t.defense_schedule !== null);

    const handleAssign = (thesisId: number, decision: 'approve' | 'request_revision') => {
        setProcessingKey(`assign-${thesisId}`);
        router.post(
            `/coordinator/thesis/${thesisId}/assign-supervisor`,
            {
                decision,
                supervisor_id: decision === 'approve' ? selectedSupervisors[thesisId] : null,
                notes:
                    decision === 'request_revision'
                        ? 'Skor kemiripan korpus terlalu tinggi (>= 60%). Mohon pertajam pembeda metodologi & objek studi.'
                        : null,
            },
            {
                preserveScroll: true,
                onFinish: () => setProcessingKey(null),
            },
        );
    };

    const runSingleSchedule = (thesisId: number) => {
        setProcessingKey(`sched-${thesisId}`);
        router.post(
            `/coordinator/thesis/${thesisId}/auto-schedule`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setProcessingKey(null),
            },
        );
    };

    const runBatchSchedule = () => {
        setProcessingKey('batch');
        router.post(
            '/coordinator/auto-schedule-batch',
            {},
            {
                preserveScroll: true,
                onFinish: () => setProcessingKey(null),
            },
        );
    };

    return (
        <div className="space-y-6">
            {/* Unified Executive Academic Ledger Strip */}
            <div className="grid grid-cols-2 divide-x divide-y divide-[#D5DCE3] overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
                <div className="p-4">
                    <div className="font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        Total Skripsi
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#0B2545]">
                        {globalMetrics.total_projects}
                    </div>
                </div>
                <div className="p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        <span className="h-2 w-2 rounded-[1px] bg-[#E27F2D]" />
                        Usulan Baru
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181916]">
                        {globalMetrics.proposed_count}
                    </div>
                </div>
                <div className="p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        <span className="h-2 w-2 rounded-[1px] bg-[#C93B2B]" />
                        Indikasi Duplikat
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#991B1B]">
                        {globalMetrics.high_similarity_alerts}
                    </div>
                </div>
                <div className="p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        <span className="h-2 w-2 rounded-[1px] bg-[#005596]" />
                        Antrean Sidang
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181916]">
                        {globalMetrics.ready_defense_count}
                    </div>
                </div>
                <div className="p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        <span className="h-2 w-2 rounded-[1px] bg-[#008ED6]" />
                        Sidang Terjadwal
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181916]">
                        {globalMetrics.scheduled_count}
                    </div>
                </div>
                <div className="p-4">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                        <span className="h-2 w-2 rounded-[1px] bg-[#1F7A4C]" />
                        Selesai / Lulus
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181916]">
                        {globalMetrics.completed_count}
                    </div>
                </div>
            </div>

            {/* Institutional Operations Bar for Batch Conflict-Free Scheduling */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] border border-[#D5DCE3] border-l-4 border-l-[#E27F2D] bg-white px-5 py-4">
                <div className="space-y-0.5">
                    <div className="font-mono text-[10px] font-semibold tracking-wider text-[#005596] uppercase">
                        MESIN PENJADWALAN SIDANG OTOMATIS • CONSTRAINT-SATISFACTION SOLVER
                    </div>
                    <h3 className="font-serif text-base font-bold text-[#0B2545]">
                        Alokasi Jadwal &amp; Penguji Bebas Bentrok ({readyForDefense.length} Mahasiswa Siap Sidang)
                    </h3>
                    <p className="max-w-2xl text-xs text-[#525D6A]">
                        Menetapkan ruangan, slot waktu 90 menit, dan 2 Dosen Penguji sesuai bidang keahlian tanpa irisan
                        jadwal terhadap Pembimbing maupun sidang lainnya.
                    </p>
                </div>

                <button
                    type="button"
                    disabled={readyForDefense.length === 0 || processingKey === 'batch'}
                    onClick={runBatchSchedule}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[5px] bg-[#E27F2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#CC6E20] disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <Calendar className="h-3.5 w-3.5" />
                    {processingKey === 'batch'
                        ? 'Memproses Penjadwalan...'
                        : `Jadwalkan Semua Antrean (${readyForDefense.length})`}
                </button>
            </div>

            {/* Clean Underline Tab Bar */}
            <div className="flex flex-wrap gap-6 border-b border-[#D5DCE3] text-xs font-semibold">
                <button
                    type="button"
                    onClick={() => setActiveTab('proposals')}
                    className={`cursor-pointer border-b-2 pb-2.5 transition ${
                        activeTab === 'proposals'
                            ? 'border-[#E27F2D] text-[#0B2545]'
                            : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                    }`}
                >
                    Verifikasi Proposal &amp; Pembimbing ({proposedTheses.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('scheduler')}
                    className={`cursor-pointer border-b-2 pb-2.5 transition ${
                        activeTab === 'scheduler'
                            ? 'border-[#E27F2D] text-[#0B2545]'
                            : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                    }`}
                >
                    Jadwal Sidang ({readyForDefense.length} Antrean · {scheduledOrCompleted.length} Terdaftar)
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('directory')}
                    className={`cursor-pointer border-b-2 pb-2.5 transition ${
                        activeTab === 'directory'
                            ? 'border-[#E27F2D] text-[#0B2545]'
                            : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                    }`}
                >
                    Beban Bimbingan &amp; Direktori ({allTheses.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('archives')}
                    className={`cursor-pointer border-b-2 pb-2.5 transition ${
                        activeTab === 'archives'
                            ? 'border-[#E27F2D] text-[#0B2545]'
                            : 'border-transparent text-[#525D6A] hover:text-[#181916]'
                    }`}
                >
                    Arsip Skripsi Alumni ({archivedTheses.length})
                </button>
            </div>

            {/* Tab 1: Proposals */}
            {activeTab === 'proposals' && (
                <div className="space-y-4">
                    {proposedTheses.length === 0 ? (
                        <div className="rounded-[6px] border border-dashed border-[#C5CED8] bg-white p-8 text-center">
                            <p className="text-xs font-semibold text-[#181916]">
                                Tidak ada usulan proposal yang menunggu keputusan.
                            </p>
                            <p className="mt-1 text-xs text-[#525D6A]">
                                Klik tombol "Reset Data" pada bilah navigasi atas apabila ingin mengulang simulasi
                                evaluasi proposal.
                            </p>
                        </div>
                    ) : (
                        proposedTheses.map((proposal) => (
                            <div
                                key={proposal.id}
                                className={`rounded-[6px] border bg-white p-5 ${
                                    proposal.similarity_score >= 60
                                        ? 'border-[#C93B2B]/50 border-l-4 border-l-[#C93B2B]'
                                        : 'border-[#D5DCE3] border-l-4 border-l-[#005596]'
                                }`}
                            >
                                <div className="grid gap-5 lg:grid-cols-12">
                                    <div className="space-y-2 lg:col-span-8">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs font-semibold text-[#005596]">
                                                {proposal.student.name} · NIM {proposal.student.identifier}
                                            </span>
                                            <span className="rounded-[4px] border border-[#D5DCE3] bg-[#F4F6F8] px-2 py-0.5 text-[11px] font-medium text-[#525D6A]">
                                                {proposal.research_field}
                                            </span>
                                            <SimilarityScoreBadge score={proposal.similarity_score} />
                                        </div>

                                        <h4 className="font-serif text-base font-bold text-[#0B2545]">
                                            {proposal.title}
                                        </h4>
                                        <p className="text-xs leading-relaxed text-[#525D6A]">{proposal.abstract}</p>

                                        {proposal.most_similar_archive_title && proposal.similarity_score >= 35 && (
                                            <div className="mt-2 flex items-start gap-2 rounded-[4px] border border-[#C93B2B]/25 bg-[#FDF6F5] px-3 py-2 text-xs text-[#7F1D1D]">
                                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C93B2B]" />
                                                <div>
                                                    <strong>Kemiripan Korpus Terdeteksi:</strong> "
                                                    {proposal.most_similar_archive_title}"
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-col justify-between rounded-[5px] border border-[#D5DCE3] bg-[#F8FAFC] p-4 lg:col-span-4">
                                        <div>
                                            <label className="block text-xs font-bold text-[#0B2545]">
                                                Penetapan Dosen Pembimbing
                                            </label>
                                            <select
                                                value={selectedSupervisors[proposal.id] ?? ''}
                                                onChange={(e) =>
                                                    setSelectedSupervisors((prev) => ({
                                                        ...prev,
                                                        [proposal.id]: Number(e.target.value),
                                                    }))
                                                }
                                                className="mt-1.5 w-full rounded-[5px] border border-[#C5CED8] bg-white px-2.5 py-2 text-xs text-[#181916]"
                                            >
                                                {lecturers.map((lec) => {
                                                    const match = lec.specialization === proposal.research_field;
                                                    return (
                                                        <option key={lec.id} value={lec.id}>
                                                            {match ? '[Sesuai Bidang] ' : ''}
                                                            {lec.name} ({lec.active_count}/{lec.max_supervisees})
                                                        </option>
                                                    );
                                                })}
                                            </select>
                                        </div>

                                        <div className="mt-4 flex gap-2">
                                            <button
                                                type="button"
                                                disabled={processingKey === `assign-${proposal.id}`}
                                                onClick={() => handleAssign(proposal.id, 'request_revision')}
                                                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-[5px] border border-[#C93B2B]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FDF3F2]"
                                            >
                                                <RotateCcw className="h-3.5 w-3.5" />
                                                Revisi Topik
                                            </button>
                                            <button
                                                type="button"
                                                disabled={processingKey === `assign-${proposal.id}`}
                                                onClick={() => handleAssign(proposal.id, 'approve')}
                                                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-[5px] bg-[#005596] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B2545]"
                                            >
                                                <Check className="h-3.5 w-3.5" />
                                                Setujui
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* Tab 2: Defense Scheduler */}
            {activeTab === 'scheduler' && (
                <div className="space-y-6">
                    <div className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                        <div className="border-b border-[#D5DCE3] bg-[#F8FAFC] px-5 py-3">
                            <h3 className="font-serif text-sm font-bold text-[#0B2545]">
                                Antrean Mahasiswa Siap Sidang ({readyForDefense.length})
                            </h3>
                        </div>
                        {readyForDefense.length === 0 ? (
                            <p className="p-5 text-xs text-[#525D6A]">
                                Seluruh mahasiswa berstatus Siap Sidang telah terjadwal.
                            </p>
                        ) : (
                            <div className="divide-y divide-[#ECEFF3] px-5">
                                {readyForDefense.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                                    >
                                        <div>
                                            <div className="text-sm font-bold text-[#0B2545]">
                                                {item.student.name}{' '}
                                                <span className="font-mono text-xs font-normal text-[#525D6A]">
                                                    (NIM {item.student.identifier})
                                                </span>
                                            </div>
                                            <div className="font-serif text-xs text-[#181916]">{item.title}</div>
                                            <div className="mt-1 text-[11px] text-[#525D6A]">
                                                Pembimbing: <strong>{item.supervisor?.name}</strong> ·{' '}
                                                {item.research_field}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={processingKey === `sched-${item.id}`}
                                            onClick={() => runSingleSchedule(item.id)}
                                            className="cursor-pointer rounded-[5px] bg-[#005596] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B2545] disabled:opacity-50"
                                        >
                                            {processingKey === `sched-${item.id}`
                                                ? 'Menjadwalkan...'
                                                : 'Tetapkan Jadwal Otomatis'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                        <div className="border-b border-[#D5DCE3] bg-[#F8FAFC] px-5 py-3">
                            <h3 className="font-serif text-sm font-bold text-[#0B2545]">
                                Daftar Sidang Terjadwal &amp; Selesai ({scheduledOrCompleted.length})
                            </h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-[#D5DCE3] bg-[#FAFBFD] font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                                    <tr>
                                        <th className="px-5 py-2.5">Mahasiswa &amp; Skripsi</th>
                                        <th className="px-5 py-2.5">Waktu &amp; Ruang</th>
                                        <th className="px-5 py-2.5">Pembimbing &amp; Penguji</th>
                                        <th className="px-5 py-2.5">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#ECEFF3]">
                                    {scheduledOrCompleted.map((item) => {
                                        const s = item.defense_schedule!;
                                        return (
                                            <tr key={item.id}>
                                                <td className="max-w-sm px-5 py-3.5 align-top">
                                                    <div className="font-bold text-[#0B2545]">
                                                        {item.student.name}{' '}
                                                        <span className="font-mono font-normal text-[#525D6A]">
                                                            ({item.student.identifier})
                                                        </span>
                                                    </div>
                                                    <div className="mt-0.5 font-serif text-[#181916]">{item.title}</div>
                                                    {s.scheduler_notes && (
                                                        <div className="mt-1 font-mono text-[10px] text-[#165B37]">
                                                            ✓ {s.scheduler_notes}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 align-top font-mono whitespace-nowrap">
                                                    <div className="font-semibold text-[#181916]">
                                                        {s.scheduled_date}
                                                    </div>
                                                    <div className="text-[#525D6A]">
                                                        {s.start_time}–{s.end_time} WIB
                                                    </div>
                                                    <div className="mt-0.5 text-[11px] font-sans font-semibold text-[#005596]">
                                                        {s.room.code} · {s.room.campus}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 align-top text-[11px] leading-relaxed">
                                                    <div>
                                                        <span className="text-[#525D6A]">Pembimbing:</span>{' '}
                                                        <strong>{s.supervisor_name}</strong>
                                                    </div>
                                                    <div>
                                                        <span className="text-[#525D6A]">Penguji 1:</span>{' '}
                                                        {s.examiner_1_name}
                                                    </div>
                                                    <div>
                                                        <span className="text-[#525D6A]">Penguji 2:</span>{' '}
                                                        {s.examiner_2_name}
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 align-top whitespace-nowrap">
                                                    <ThesisStatusBadge status={item.status} label={item.status_label} />
                                                    {s.grade_letter && (
                                                        <div className="mt-1.5 font-mono text-xs font-bold text-[#165B37]">
                                                            Nilai: {s.final_score} ({s.grade_letter})
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 3: Directory & Lecturer Quota */}
            {activeTab === 'directory' && (
                <div className="space-y-6">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {lecturers.map((lec) => {
                            const pct = Math.min(100, Math.round((lec.active_count / lec.max_supervisees) * 100));
                            return (
                                <div key={lec.id} className="rounded-[6px] border border-[#D5DCE3] bg-white p-4">
                                    <div className="truncate text-xs font-bold text-[#0B2545]">{lec.name}</div>
                                    <div className="mt-0.5 truncate text-[11px] text-[#525D6A]">
                                        {lec.specialization}
                                    </div>
                                    <div className="mt-3 flex items-center justify-between font-mono text-xs">
                                        <span className="text-[11px] text-[#525D6A]">Kuota Aktif</span>
                                        <span className="font-bold text-[#005596]">
                                            {lec.active_count}/{lec.max_supervisees}
                                        </span>
                                    </div>
                                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-[2px] bg-[#ECEFF3]">
                                        <div
                                            className="h-full bg-[#005596]"
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                        <div className="border-b border-[#D5DCE3] bg-[#F8FAFC] px-5 py-3">
                            <h3 className="font-serif text-sm font-bold text-[#0B2545]">
                                Direktori Skripsi Program Studi Computer Science
                            </h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-[#D5DCE3] bg-[#FAFBFD] font-mono text-[10px] font-semibold tracking-wider text-[#525D6A] uppercase">
                                    <tr>
                                        <th className="px-5 py-2.5">Mahasiswa</th>
                                        <th className="px-5 py-2.5">Judul &amp; Peminatan</th>
                                        <th className="px-5 py-2.5">Dosen Pembimbing</th>
                                        <th className="px-5 py-2.5">Indeks Kemiripan</th>
                                        <th className="px-5 py-2.5">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#ECEFF3]">
                                    {allTheses.map((t) => (
                                        <tr key={t.id}>
                                            <td className="px-5 py-3 align-top whitespace-nowrap">
                                                <div className="font-bold text-[#0B2545]">{t.student.name}</div>
                                                <div className="font-mono text-[11px] text-[#525D6A]">
                                                    NIM {t.student.identifier}
                                                </div>
                                            </td>
                                            <td className="max-w-md px-5 py-3 align-top">
                                                <div className="font-serif font-semibold text-[#181916]">{t.title}</div>
                                                <div className="mt-0.5 text-[11px] text-[#525D6A]">
                                                    {t.research_field} · Bab {t.current_chapter}/5
                                                </div>
                                            </td>
                                            <td className="px-5 py-3 align-top text-[#181916]">
                                                {t.supervisor?.name ?? (
                                                    <span className="text-[#9A4D0C]">Belum ditetapkan</span>
                                                )}
                                            </td>
                                            <td className="px-5 py-3 align-top whitespace-nowrap">
                                                <SimilarityScoreBadge score={t.similarity_score} />
                                            </td>
                                            <td className="px-5 py-3 align-top whitespace-nowrap">
                                                <ThesisStatusBadge status={t.status} label={t.status_label} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 4: Alumni Repository */}
            {activeTab === 'archives' && (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                        <TopicSimilarityCopilot />
                    </div>
                    <div className="space-y-3 lg:col-span-6">
                        <div className="font-mono text-[11px] font-semibold tracking-wider text-[#525D6A] uppercase">
                            Repositori Skripsi Alumni Terindeks ({archivedTheses.length})
                        </div>
                        <div className="divide-y divide-[#E5E9EE] overflow-hidden rounded-[6px] border border-[#D5DCE3] bg-white">
                            {archivedTheses.map((arch) => (
                                <div key={arch.id} className="p-4">
                                    <div className="flex items-center justify-between text-[11px]">
                                        <span className="font-semibold text-[#005596]">{arch.research_field}</span>
                                        <span className="font-mono text-[#525D6A]">Lulusan {arch.graduation_year}</span>
                                    </div>
                                    <h4 className="mt-1 font-serif text-sm font-bold text-[#0B2545]">{arch.title}</h4>
                                    <p className="mt-1 text-xs leading-relaxed text-[#525D6A]">{arch.abstract}</p>
                                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-mono text-[11px] text-[#525D6A]">
                                            {arch.author_name} ({arch.author_nim})
                                        </span>
                                        <div className="flex flex-wrap gap-1">
                                            {arch.keywords.map((kw) => (
                                                <span
                                                    key={kw}
                                                    className="rounded-[3px] border border-[#D5DCE3] bg-[#F4F6F8] px-1.5 py-0.5 font-mono text-[10px] text-[#525D6A]"
                                                >
                                                    {kw}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
