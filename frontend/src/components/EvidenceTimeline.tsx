import React from 'react';
import { VerificationFinding } from '../types';
import { RiskIndicator } from './RiskIndicator';
import { Cpu, CheckCircle2, AlertOctagon, Info } from 'lucide-react';

interface Props {
  findings: VerificationFinding[];
}

export const EvidenceTimeline: React.FC<Props> = ({ findings }) => {
  if (!findings || findings.length === 0) {
    return (
      <div className="p-5 rounded-2xl glass-panel text-center text-xs font-semibold text-stone-600">
        <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto mb-1.5" />
        No anomalous indicators or risk flags detected in this document.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {findings.map((f) => {
        const isCritical = f.severity === 'CRITICAL' || f.severity === 'HIGH';

        return (
          <div
            key={f.id}
            className={`p-4 rounded-2xl transition-all ${
              isCritical
                ? 'bg-rose-50/70 border border-rose-200/80 shadow-xs'
                : 'glass-panel hover:bg-white/90'
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                {isCritical ? (
                  <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <Info className="w-4 h-4 text-stone-500 shrink-0" />
                )}
                <h4 className="text-xs sm:text-sm font-bold text-stone-900 tracking-tight">
                  {f.finding_type.replace(/_/g, ' ')}
                </h4>
              </div>
              <RiskIndicator severity={f.severity} />
            </div>

            <div className="mb-2 p-2.5 rounded-xl bg-[#F8F5EE]/90 border border-stone-200/80 font-mono text-xs text-stone-900 break-words">
              <span className="text-stone-500 font-sans font-semibold mr-2">Evidence:</span>
              <span className="font-semibold">{f.evidence}</span>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed mb-3">
              {f.explanation}
            </p>

            <div className="flex items-center justify-between pt-2.5 border-t border-stone-200/70 text-[11px] text-stone-500">
              <div className="flex items-center gap-1.5 font-medium">
                <Cpu className="w-3.5 h-3.5 text-stone-600" />
                <span>Detection: <strong className="text-stone-800">{f.detection_method}</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-stone-500">Confidence:</span>
                <span className="px-2 py-0.5 rounded-md bg-stone-100 border border-stone-200 text-stone-800 font-bold font-mono text-[10px]">
                  {(f.confidence * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
