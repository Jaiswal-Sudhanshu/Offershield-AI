import React, { useState } from 'react';
import { api } from '../services/api';
import { FraudReport } from '../types';
import { AlertTriangle, ShieldAlert, X, CheckCircle2, Loader2 } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (report: FraudReport) => void;
}

export const ReportFraudModal: React.FC<Props> = ({ isOpen, onClose, onSuccess }) => {
  const [company, setCompany] = useState('');
  const [recruiterEmail, setRecruiterEmail] = useState('');
  const [description, setDescription] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !description.trim()) {
      setError('Please provide the company name and a detailed incident description.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.submitFraudReport({
        reported_company: company.trim(),
        reported_recruiter_email: recruiterEmail.trim() || undefined,
        incident_description: description.trim(),
        evidence_text: evidenceText.trim() || undefined
      });
      onSuccess(res);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit fraud report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-fraud-title"
        className="w-full max-w-lg rounded-3xl glass-panel-elevated p-6 sm:p-7 relative text-stone-900"
      >
        <button
          onClick={onClose}
          aria-label="Close fraud reporting dialog"
          className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-700 shadow-xs">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 id="report-fraud-title" className="text-lg font-extrabold text-stone-900 tracking-tight">Report Recruitment Fraud</h3>
            <p className="text-xs text-stone-500">Accountable fraud investigation &amp; verified registry intake</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Reported Company / Entity Name <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Apex Global Operations, Shell Recruitment Ltd"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Suspicious Recruiter Email (Optional)
            </label>
            <input
              type="email"
              value={recruiterEmail}
              onChange={(e) => setRecruiterEmail(e.target.value)}
              placeholder="e.g. barclays.recruiting.team@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Incident Details <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what occurred (e.g. asked for registration fee, counterfeit offer letter format, impersonation)..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Documentary Evidence Snippets (Optional)
            </label>
            <textarea
              rows={2}
              value={evidenceText}
              onChange={(e) => setEvidenceText(e.target.value)}
              placeholder="Paste email headers, UPI IDs, bank details, or suspicious text lines..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 font-mono focus:outline-none focus:border-[#ED8240]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-200/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-bold text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-full card-canary font-black text-xs text-stone-950 transition-all flex items-center gap-2 hover:brightness-105 active:scale-95 disabled:opacity-50 shadow-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-stone-900" />
                  <span>Submitting Report...</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4 text-stone-900" />
                  <span>Submit to Investigation Queue</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
