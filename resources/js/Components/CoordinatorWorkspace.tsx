import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Archive,
    CalendarClock,
    Check,
    Cpu,
    Layers,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    Users,
} from 'lucide-react';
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
            {/* Executive Back-Office KPI Strip */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-slate-500">Total Proyek Aktif</div>
                    <div className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
                        {globalMetrics.total_projects}
                    </div>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-amber-800">Proposal Menunggu</div>
                    <div className="mt-1 font-mono text-2xl font-extrabold text-amber-900">
                        {globalMetrics.proposed_count}
                    </div>
                </div>
                <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-rose-800">Alert Duplikasi (&ge;50%)</div>
                    <div className="mt-1 font-mono text-2xl font-extrabold text-rose-700">
                        {globalMetrics.high_similarity_alerts}
                    </div>
                </div>
                <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-violet-800">Antrean Siap Sidang</div>
                    <div className="mt-1 font-mono text-2xl font-extrabold text-violet-900">
                        {globalMetrics.ready_defense_count}
                    </div>
                </div>
                <div className="rounded-2xl border border-cyan-200 bg-cyan-50/50 p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-cyan-800">Sidang Terjadwal</div>
                    <div className="mt-1 font-mono text-2xl font-extrabold text-cyan-900">
                        {globalMetrics.scheduled_count}
                    </div>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
                    <div className="text-[11px] font-semibold text-emerald-800">Lulus Sidang</div>
                    <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-900">
                        {globalMetrics.completed_count}
                    </div>
                </div>
            </div>

            {/* Constraint-Satisfaction Auto-Scheduler Action Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 text-white shadow-sm">
                <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-300 ring-1 ring-indigo-400/30">
                        <Cpu className="h-3.5 w-3.5" />
                        Constraint-Satisfaction Defense Solver
                    </div>
                    <h3 className="text-base font-bold">
                        Conflict-Free Auto-Scheduler Sidang Skripsi ({readyForDefense.length} Mahasiswa dalam Antrean)
                    </h3>
                    <p className="max-w-2xl text-xs text-slate-300">
                        Mencocokkan otomatis ketersediaan slot Dosen Pembimbing + 2 Dosen Penguji sesuai bidang keahlian
                        + kapasitas Ruangan Kampus dengan jaminan 0 bentrok jadwal (`DB::transaction` + row locking).
                    </p>
                </div>

                <button
                    type="button"
                    disabled={readyForDefense.length === 0 || processingKey === 'batch'}
                    onClick={runBatchSchedule}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <CalendarClock className="h-4 w-4" />
                    {processingKey === 'batch'
                        ? 'Menjalankan Solver...'
                        : `Auto-Schedule Semua (${readyForDefense.length} Sidang)`}
                </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                <button
                    type="button"
                    onClick={() => setActiveTab('proposals')}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        activeTab === 'proposals'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <Sparkles className="h-4 w-4" />
                    Evaluasi Proposal & Alokasi ({proposedTheses.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('scheduler')}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        activeTab === 'scheduler'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <CalendarClock className="h-4 w-4" />
                    Penjadwalan Sidang ({readyForDefense.length} Antrean • {scheduledOrCompleted.length} Terjadwal)
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('directory')}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        activeTab === 'directory'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <Users className="h-4 w-4" />
                    Kuota Dosen & Semua Skripsi ({allTheses.length})
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('archives')}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                        activeTab === 'archives'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                >
                    <Archive className="h-4 w-4" />
                    Korpus Arsip Alumni & Uji Kemiripan ({archivedTheses.length})
                </button>
            </div>

            {/* Tab 1: Proposal Approval & Supervisor Allocation */}
            {activeTab === 'proposals' && (
                <div className="space-y-4">
                    {proposedTheses.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                            <p className="text-sm font-semibold text-slate-700">
                                Semua pengajuan proposal telah diproses!
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                Gunakan tombol "Reset Demo" di kanan atas bila ingin menguji ulang skenario persetujuan proposal.
                            </p>
                        </div>
                    ) : (
                        proposedTheses.map((proposal) => (
                            <div
                                key={proposal.id}
                                className={`rounded-2xl border bg-white p-5 shadow-xs ${
                                    proposal.similarity_score >= 60 ? 'border-rose-300' : 'border-slate-200'
                                }`}
                            >
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div className="max-w-3xl space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-mono text-xs font-bold text-indigo-700">
                                                {proposal.student.name} ({proposal.student.identifier})
                                            </span>
                                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                                {proposal.research_field}
                                            </span>
                                            <SimilarityScoreBadge score={proposal.similarity_score} />
                                        </div>
                                        <h4 className="text-base font-bold text-slate-900">{proposal.title}</h4>
                                        <p className="text-xs leading-relaxed text-slate-600">{proposal.abstract}</p>

                                        {proposal.most_similar_archive_title && proposal.similarity_score >= 35 && (
                                            <div
                                                className={`mt-2 flex items-start gap-2 rounded-xl border p-3 text-xs ${
                                                    proposal.similarity_score >= 60
                                                        ? 'border-rose-200 bg-rose-50 text-rose-900'
                                                        : 'border-amber-200 bg-amber-50 text-amber-900'
                                                }`}
                                            >
                                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                                                <div>
                                                    <strong>Terdeteksi Mirip dengan Arsip:</strong> "
                                                    {proposal.most_similar_archive_title}"
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="w-full space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:w-80">
                                        <label className="block text-xs font-bold text-slate-700">
                                            Pilih Dosen Pembimbing
                                        </label>
                                        <select
                                            value={selectedSupervisors[proposal.id] ?? ''}
                                            onChange={(e) =>
                                                setSelectedSupervisors((prev) => ({
                                                    ...prev,
                                                    [proposal.id]: Number(e.target.value),
                                                }))
                                            }
                                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
                                        >
                                            {lecturers.map((lec) => {
                                                const match = lec.specialization === proposal.research_field;
                                                return (
                                                    <option key={lec.id} value={lec.id}>
                                                        {match ? '★ ' : ''}
                                                        {lec.name} ({lec.active_count}/{lec.max_supervisees})
                                                    </option>
                                                );
                                            })}
                                        </select>

                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                disabled={processingKey === `assign-${proposal.id}`}
                                                onClick={() => handleAssign(proposal.id, 'request_revision')}
                                                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                                            >
                                                <RotateCcw className="h-3.5 w-3.5" />
                                                Tolak / Revisi
                                            </button>
                                            <button
                                                type="button"
                                                disabled={processingKey === `assign-${proposal.id}`}
                                                onClick={() => handleAssign(proposal.id, 'approve')}
                                                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                                            >
                                                <Check className="h-3.5 w-3.5" />
                                                ACC & Assign
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* Tab 2: Conflict-Free Defense Scheduler */}
            {activeTab === 'scheduler' && (
                <div className="space-y-6">
                    {/* Queue waiting for scheduling */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                        <h3 className="text-sm font-bold text-slate-900">
                            Antrean Mahasiswa Siap Sidang ({readyForDefense.length})
                        </h3>
                        {readyForDefense.length === 0 ? (
                            <p className="mt-2 text-xs text-slate-500">
                                Tidak ada antrean tertunda — seluruh mahasiswa siap sidang telah memperoleh jadwal!
                            </p>
                        ) : (
                            <div className="mt-3 divide-y divide-slate-100">
                                {readyForDefense.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                                    >
                                        <div>
                                            <div className="text-sm font-bold text-slate-900">
                                                {item.student.name}{' '}
                                                <span className="font-mono text-xs font-normal text-slate-500">
                                                    ({item.student.identifier})
                                                </span>
                                            </div>
                                            <div className="text-xs text-slate-700">{item.title}</div>
                                            <div className="mt-1 text-[11px] text-slate-500">
                                                Pembimbing: <strong>{item.supervisor?.name}</strong> • Bidang:{' '}
                                                {item.research_field}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={processingKey === `sched-${item.id}`}
                                            onClick={() => runSingleSchedule(item.id)}
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-50"
                                        >
                                            <CalendarClock className="h-4 w-4" />
                                            {processingKey === `sched-${item.id}`
                                                ? 'Mencari Slot...'
                                                : 'Auto-Plot Jadwal & Penguji'}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Master Schedule Table */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                        <h3 className="text-sm font-bold text-slate-900">
                            Master Jadwal Sidang Terverifikasi Bebas Bentrok ({scheduledOrCompleted.length})
                        </h3>
                        <div className="mt-4 space-y-3">
                            {scheduledOrCompleted.map((item) => {
                                const s = item.defense_schedule!;
                                return (
                                    <div
                                        key={item.id}
                                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-xs"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="font-bold text-slate-900">
                                                {item.student.name} ({item.student.identifier}) —{' '}
                                                <span className="text-indigo-700">{item.title}</span>
                                            </div>
                                            <ThesisStatusBadge status={item.status} label={item.status_label} />
                                        </div>

                                        <div className="mt-2.5 grid gap-2 text-slate-700 sm:grid-cols-4">
                                            <div>
                                                <span className="text-slate-400">Waktu:</span>{' '}
                                                <strong className="font-mono">
                                                    {s.scheduled_date} ({s.start_time}–{s.end_time})
                                                </strong>
                                            </div>
                                            <div>
                                                <span className="text-slate-400">Ruangan:</span>{' '}
                                                <strong>
                                                    {s.room.code} ({s.room.campus})
                                                </strong>
                                            </div>
                                            <div>
                                                <span className="text-slate-400">Pembimbing:</span>{' '}
                                                <strong>{s.supervisor_name}</strong>
                                            </div>
                                            <div>
                                                <span className="text-slate-400">Penguji 1 & 2:</span>{' '}
                                                <strong>
                                                    {s.examiner_1_name} & {s.examiner_2_name}
                                                </strong>
                                            </div>
                                        </div>

                                        {s.scheduler_notes && (
                                            <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                                {s.scheduler_notes}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {/* Tab 3: Lecturer Workload & All Theses */}
            {activeTab === 'directory' && (
                <div className="space-y-6">
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        {lecturers.map((lec) => {
                            const pct = Math.min(100, Math.round((lec.active_count / lec.max_supervisees) * 100));
                            return (
                                <div key={lec.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                    <div className="truncate text-xs font-bold text-slate-900">{lec.name}</div>
                                    <div className="mt-0.5 truncate text-[11px] text-slate-500">
                                        {lec.specialization}
                                    </div>
                                    <div className="mt-3 flex items-center justify-between font-mono text-xs">
                                        <span className="text-slate-500">Kuota Aktif</span>
                                        <span className="font-bold text-indigo-700">
                                            {lec.active_count}/{lec.max_supervisees}
                                        </span>
                                    </div>
                                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className="h-full rounded-full bg-indigo-600"
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <Layers className="h-4 w-4 text-indigo-600" />
                            Direktori Lengkap Skripsi Mahasiswa
                        </h3>
                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-200 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                                    <tr>
                                        <th className="pb-2.5">Mahasiswa</th>
                                        <th className="pb-2.5">Judul & Bidang</th>
                                        <th className="pb-2.5">Pembimbing</th>
                                        <th className="pb-2.5">Kemiripan</th>
                                        <th className="pb-2.5">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {allTheses.map((t) => (
                                        <tr key={t.id}>
                                            <td className="py-3 pr-3">
                                                <div className="font-bold text-slate-900">{t.student.name}</div>
                                                <div className="font-mono text-[11px] text-slate-500">
                                                    {t.student.identifier}
                                                </div>
                                            </td>
                                            <td className="max-w-md py-3 pr-3">
                                                <div className="font-semibold text-slate-900">{t.title}</div>
                                                <div className="text-[11px] text-slate-500">
                                                    {t.research_field} • Bab {t.current_chapter}/5
                                                </div>
                                            </td>
                                            <td className="py-3 pr-3 text-slate-700">
                                                {t.supervisor?.name ?? (
                                                    <span className="text-amber-600">Belum dialokasikan</span>
                                                )}
                                            </td>
                                            <td className="py-3 pr-3">
                                                <SimilarityScoreBadge score={t.similarity_score} />
                                            </td>
                                            <td className="py-3">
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

            {/* Tab 4: Historical Alumni Archive & Interactive Similarity Sandbox */}
            {activeTab === 'archives' && (
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="lg:col-span-6">
                        <TopicSimilarityCopilot />
                    </div>
                    <div className="space-y-3 lg:col-span-6">
                        <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                            Repositori Skripsi Alumni Terindeks ({archivedTheses.length})
                        </h3>
                        {archivedTheses.map((arch) => (
                            <div key={arch.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                                <div className="flex items-center justify-between text-[11px] text-slate-500">
                                    <span className="font-semibold text-indigo-700">{arch.research_field}</span>
                                    <span className="font-mono">Lulusan {arch.graduation_year}</span>
                                </div>
                                <h4 className="mt-1 text-sm font-bold text-slate-900">{arch.title}</h4>
                                <p className="mt-1 text-xs text-slate-600">{arch.abstract}</p>
                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[11px] font-medium text-slate-500">
                                        Penulis: {arch.author_name} ({arch.author_nim})
                                    </span>
                                    <div className="flex flex-wrap gap-1">
                                        {arch.keywords.map((kw) => (
                                            <span
                                                key={kw}
                                                className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600"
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
            )}
        </div>
    );
}
