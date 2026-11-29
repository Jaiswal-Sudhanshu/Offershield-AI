import React from 'react';
import { FindingSeverity } from '../types';

interface Props {
  severity: FindingSeverity;
}

export const RiskIndicator: React.FC<Props> = ({ severity }) => {
  const styles: Record<FindingSeverity, { bg: string; text: string; dot: string; border: string }> = {
    LOW: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-800',
      dot: 'bg-emerald-600',
      border: 'border-emerald-500/20'
    },
    MEDIUM: {
      bg: 'bg-amber-500/15',
      text: 'text-amber-900',
      dot: 'bg-amber-600',
      border: 'border-amber-500/30'
    },
    HIGH: {
      bg: 'bg-orange-500/15',
      text: 'text-orange-950',
      dot: 'bg-[#ED8240]',
      border: 'border-orange-500/30'
    },
    CRITICAL: {
      bg: 'bg-rose-500/15',
      text: 'text-rose-950',
      dot: 'bg-rose-600',
      border: 'border-rose-500/30'
    }
  };

  const current = styles[severity] || styles.LOW;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${current.bg} ${current.text} ${current.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${current.dot}`} />
      {severity}
    </span>
  );
};
