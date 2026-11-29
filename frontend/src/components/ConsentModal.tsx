import React, { useState } from 'react';
import { api } from '../services/api';
import { ConsentRequest } from '../types';
import { Lock, ShieldCheck, X, AlertTriangle, CheckSquare, Square, Trash2, Calendar } from 'lucide-react';

interface Props {
  isOpen: boolean;
  consent: ConsentRequest | null;
  onClose: () => void;
  onUpdated: (updated: ConsentRequest) => void;
}

export const ConsentModal: React.FC<Props> = ({ isOpen, consent, onClose, onUpdated }) => {
  if (!isOpen || !consent) return null;

  const [permittedFields, setPermittedFields] = useState<string[]>(
    consent.permitted_fields && consent.permitted_fields.length > 0
      ? consent.permitted_fields
      : consent.requested_fields
  );
  const [validDays, setValidDays] = useState<number>(14);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const toggleField = (field: string) => {
    if (permittedFields.includes(field)) {
      setPermittedFields(permittedFields.filter((f) => f !== field));
    } else {
      setPermittedFields([...permittedFields, field]);
    }
  };

  const handleGrant = async () => {
    if (permittedFields.length === 0) {
      setError('Please select at least one field to permit access.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.grantConsent(consent.id, permittedFields, validDays);
      onUpdated(res);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to grant consent');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      const res = await api.rejectConsent(consent.id);
      onUpdated(res);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to reject consent');
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    setLoading(true);
    try {
      const res = await api.revokeConsent(consent.id);
      onUpdated(res);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to revoke consent');
    } finally {
      setLoading(false);
    }
  };

  const fieldLabels: Record<string, string> = {
    ctc: 'Total Annual Compensation (CTC)',
    fixed_comp: 'Fixed Base Component',
    variable_comp: 'Variable / Performance Bonus',
    joining_date: 'Official Joining Date',
    offer_date: 'Offer Issuance Date',
    company_name: 'Hiring Company Identity',
    job_title: 'Designation / Job Role'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-modal-title"
        className="w-full max-w-md rounded-3xl glass-panel-elevated p-6 sm:p-7 relative text-stone-900"
      >
        <button
          onClick={onClose}
          aria-label="Close compensation consent dialog"
          className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl card-canary flex items-center justify-center text-stone-900 shadow-xs">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 id="consent-modal-title" className="text-lg font-extrabold text-stone-900 tracking-tight">Compensation Consent</h3>
            <p className="text-xs text-stone-500">Zero-knowledge candidate access scoping</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-4">
          {/* Purpose & Requester Card */}
          <div className="p-4 rounded-2xl bg-[#F8F5EE] border border-stone-200">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-bold text-stone-500 uppercase tracking-wider text-[10px]">Recipient HR Organization:</span>
              <span className="px-2 py-0.5 rounded-full bg-white border border-stone-200 text-stone-900 font-bold text-[11px]">
                {consent.company_name}
              </span>
            </div>
            <p className="text-xs font-semibold text-stone-900 mt-2">{consent.purpose}</p>
          </div>

          {/* Granular Field Scoping */}
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-2">
              Select Permitted Compensation Data Points:
            </label>
            <div className="space-y-2">
              {consent.requested_fields.map((field) => {
                const isSelected = permittedFields.includes(field);
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() => toggleField(field)}
                    disabled={consent.status !== 'PENDING'}
                    className={`w-full flex items-center justify-between p-3 rounded-2xl border text-xs transition-all ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/30 text-stone-950 font-bold'
                        : 'bg-white border-stone-200 text-stone-600 font-medium hover:border-stone-300'
                    }`}
                  >
                    <span>{fieldLabels[field] || field}</span>
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-[#ED8240]" />
                    ) : (
                      <Square className="w-4 h-4 text-stone-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expiration Configuration */}
          {consent.status === 'PENDING' && (
            <div className="flex items-center justify-between p-3 rounded-2xl bg-white border border-stone-200 text-xs">
              <div className="flex items-center gap-2 text-stone-700 font-bold">
                <Calendar className="w-4 h-4 text-[#ED8240]" />
                <span>Consent Validity Window:</span>
              </div>
              <select
                value={validDays}
                onChange={(e) => setValidDays(Number(e.target.value))}
                className="bg-[#F8F5EE] border border-stone-200 rounded-lg px-2.5 py-1 text-xs font-bold text-stone-900 focus:outline-none"
              >
                <option value={7}>7 Days</option>
                <option value={14}>14 Days (Default)</option>
                <option value={30}>30 Days</option>
              </select>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2">
            {consent.status === 'PENDING' && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleReject}
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-full glass-pill text-xs font-bold text-stone-600 hover:text-stone-950 hover:bg-stone-100"
                >
                  Reject Request
                </button>
                <button
                  type="button"
                  onClick={handleGrant}
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-full card-canary font-black text-xs text-stone-950 hover:brightness-105 active:scale-95 shadow-xs"
                >
                  Grant Access
                </button>
              </div>
            )}

            {consent.status === 'GRANTED' && (
              <div className="space-y-3">
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-950 flex items-center gap-2 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Active access granted to HR. You may revoke at any second.</span>
                </div>
                <button
                  type="button"
                  onClick={handleRevoke}
                  disabled={loading}
                  className="w-full py-2.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-950 hover:bg-rose-500/25 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-rose-600" />
                  <span>Revoke Access Immediately (Enforce HTTP 403)</span>
                </button>
              </div>
            )}

            {consent.status === 'REVOKED' && (
              <div className="p-3 rounded-2xl bg-stone-100 border border-stone-200 text-xs text-stone-600 text-center font-bold">
                Consent was revoked on {new Date(consent.revoked_at || '').toLocaleDateString()}. Access is permanently blocked.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
