import React from 'react';

export function BinusRibbonBar() {
    return (
        <div className="flex h-1 w-full">
            <div className="h-full w-3/5 bg-[#005596]" />
            <div className="h-full w-1/4 bg-[#008ED6]" />
            <div className="h-full w-[15%] bg-[#E27F2D]" />
        </div>
    );
}

export function BinusBrandLockup({ inverted = false }: { inverted?: boolean }) {
    return (
        <div className="flex items-center gap-3">
            {/* Official-style vertical academic ribbon emblem */}
            <div className="relative flex h-9 w-8 shrink-0 flex-col overflow-hidden rounded-b-[4px] border border-[#00447A]/20 bg-[#005596]">
                <div className="h-1.5 w-full bg-[#E27F2D]" />
                <div className="flex flex-1 items-center justify-center font-serif text-sm font-bold tracking-tight text-white">
                    TF
                </div>
                <div className="h-1 w-full bg-[#008ED6]" />
            </div>

            <div className="leading-tight">
                <div className="flex items-baseline gap-2">
                    <span
                        className={`font-serif text-[17px] font-bold tracking-tight ${
                            inverted ? 'text-white' : 'text-[#0B2545]'
                        }`}
                    >
                        ThesisFlow
                    </span>
                    <span
                        className={`font-mono text-[10px] font-semibold tracking-wider uppercase ${
                            inverted ? 'text-[#7CC8F8]' : 'text-[#005596]'
                        }`}
                    >
                        BINUS • SoCS
                    </span>
                </div>
                <div className={`text-[11px] ${inverted ? 'text-slate-300' : 'text-[#525D6A]'}`}>
                    School of Computer Science — Academic Thesis &amp; Defense System
                </div>
            </div>
        </div>
    );
}
