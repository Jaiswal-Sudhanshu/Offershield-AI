import React from 'react';
import { OfferStatus } from '../types';
import { ShieldCheck, AlertTriangle, HelpCircle, RefreshCw, XCircle } from 'lucide-react';

interface Props {
  status: OfferStatus;
  size?: 'sm' | 'md' | 'lg';
}

export const VerificationBadge: React.FC<Props> = ({ status, size = 'md' }) => {
  const configs: Record<OfferStatus, { label: string; bg: string; text: string; border: string; icon: any }> = {
    VERIFIED_AGAINST_EVIDENCE: {
      label: 'Verified Against Available Evidence',
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-900',
      border: 'border-emerald-500/25',
      icon: ShieldCheck
    },
    SUSPICIOUS: {
      label: 'Suspicious Document Detected',
      bg: 'bg-rose-500/15',
      text: 'text-rose-950',
      border: 'border-rose-500/30',
      icon: XCircle
    },
    MANUAL_REVIEW_REQUIRED: {
      label: 'Manual Review Required',
      bg: 'bg-amber-500/15',
      text: 'text-amber-950',
      border: 'border-amber-500/30',
      icon: AlertTriangle
    },
    UNABLE_TO_VERIFY: {
      label: 'Unable to Independently Verify',
      bg: 'bg-stone-200/60',
      text: 'text-stone-700',
      border: 'border-stone-300',
      icon: HelpCircle
    },
    PROCESSING: {
      label: 'Analysis in Progress',
      bg: 'bg-blue-500/10',
      text: 'text-blue-900',
      border: 'border-blue-500/25',
      icon: RefreshCw
    }
  };

  const config = configs[status] || configs.UNABLE_TO_VERIFY;
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-[11px] px-2.5 py-0.5 gap-1 font-semibold',
    md: 'text-xs px-3 py-1 gap-1.5 font-bold',
    lg: 'text-sm px-4 py-1.5 gap-2 font-bold'
  }[size];

  return (
    <span className={`inline-flex items-center rounded-full border ${config.bg} ${config.text} ${config.border} ${sizeClasses} shadow-xs`}>
      <Icon className={`w-3.5 h-3.5 shrink-0 ${status === 'PROCESSING' ? 'animate-spin text-blue-600' : ''}`} />
      <span>{config.label}</span>
    </span>
  );
};
