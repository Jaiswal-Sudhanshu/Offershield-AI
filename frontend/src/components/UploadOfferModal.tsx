import React, { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { OfferDetail } from '../types';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, X, Loader2, Sparkles } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (offer: OfferDetail) => void;
}

export const UploadOfferModal: React.FC<Props> = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useAuth();
  const candidateName = user?.full_name || 'Alex Rivera';
  const [file, setFile] = useState<File | null>(null);
  const [companyOverride, setCompanyOverride] = useState('');
  const [roleOverride, setRoleOverride] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select an employment offer letter document.');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      const offer = await api.uploadOffer(file, companyOverride || undefined, roleOverride || undefined);
      onSuccess(offer);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Verification pipeline encountered an error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleUseSample = (type: 'genuine' | 'duplicate' | 'suspicious') => {
    let content = '';
    let name = '';

    if (type === 'genuine') {
      name = 'TechCorp_Senior_Offer.txt';
      content = `
OFFER OF EMPLOYMENT
Date: 20 November 2026
Offer Reference: TC-2026-ENG-9912
Offer to: ${candidateName}

Dear ${candidateName},
TechCorp Global is delighted to extend an offer for the role of Senior Full Stack Engineer.
Reporting Date / Joining Date: 15 January 2027.

Compensation Structure:
Total Compensation: INR 2,400,000 per annum
Fixed Component: INR 1,900,000
Variable Component: INR 500,000

Authorized Signatory: Priya Sharma, Head of Talent Acquisition
Recruiter Email: hr@techcorp.com
`;
    } else if (type === 'duplicate') {
      name = 'Duplicate_Google_Letter.txt';
      content = `
CONFIDENTIAL EMPLOYMENT OFFER LETTER
Date: 15 October 2026
Offer Reference: GOOG-2026-ENG-8491
Offer to: ${candidateName}

Dear ${candidateName},
On behalf of Google, we are pleased to offer you the position of Senior Software Engineer.
Your reporting date and Joining Date: 15 December 2026.
Reporting Location: Bangalore Tech Park, India.

Compensation Details:
Total Compensation: INR 2,800,000 per annum
Fixed Component: INR 2,200,000 per annum
Variable Component: INR 600,000 per annum

Authorized Signatory: Sarah Jenkins, VP of Engineering
Contact Recruiter: sjenkins@google.com
We welcome you to Google and look forward to building the future together.
`;
    } else {
      name = 'Apex_Suspicious_Offer.txt';
      content = `
APPOINTMENT LETTER — GLOBAL BANKING OPERATIONS
Date: 10 November 2026
Offer Reference: GBO-IND-881
Candidate Name: ${candidateName}

Dear ${candidateName},
Welcome to Barclays Investment Banking Division.
Joining Date: 01 January 2027.
Position: Senior Risk Analyst.

Compensation:
Total Compensation: INR 3,200,000
Fixed Component: INR 1,500,000
Variable Component: INR 800,000

Authorized Signatory: Agent Smith
Official Recruiter: barclays.careers.desk.inbox@gmail.com
Please transfer documentation verification security fee of Rs 15,000 to initiate background screening.
`;
    }

    const blob = new Blob([content.trim()], { type: 'text/plain' });
    const sampleFile = new File([blob], name, { type: 'text/plain' });
    setFile(sampleFile);
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        className="w-full max-w-lg rounded-3xl glass-panel-elevated p-6 sm:p-7 relative text-stone-900"
      >
        <button
          onClick={onClose}
          aria-label="Close upload dialog"
          className="absolute top-5 right-5 p-2 rounded-full text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl card-canary flex items-center justify-center text-stone-900 shadow-xs">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div>
            <h3 id="upload-modal-title" className="text-lg font-extrabold text-stone-900 tracking-tight">Upload &amp; Verify Offer Letter</h3>
            <p className="text-xs text-stone-500">AI OCR, SHA-256 duplicate detection &amp; recruiter domain check</p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-4">
          {/* File Dropzone */}
          <div className="border-2 border-dashed border-stone-300 hover:border-[#ED8240] rounded-2xl p-6 text-center transition-all bg-[#F8F5EE]/70">
            <input
              type="file"
              id="offerFileInput"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
            <label htmlFor="offerFileInput" className="cursor-pointer flex flex-col items-center">
              <FileText className="w-10 h-10 text-stone-400 mb-2" />
              {file ? (
                <div className="space-y-1">
                  <p className="text-sm font-bold text-stone-900">{file.name}</p>
                  <p className="text-xs text-stone-500 font-mono">{(file.size / 1024).toFixed(1)} KB &bull; Ready for verification</p>
                </div>
              ) : (
                <div className="space-y-1">
                  <p className="text-sm font-bold text-stone-900">Click to browse or drop file here</p>
                  <p className="text-xs text-stone-500">PDF, PNG, JPG or text up to 15 MB</p>
                </div>
              )}
            </label>
          </div>

          {/* Quick Demo Pre-sets */}
          <div className="p-3.5 rounded-2xl bg-white border border-stone-200">
            <div className="flex items-center gap-1.5 mb-2.5">
              <Sparkles className="w-3.5 h-3.5 text-[#ED8240]" />
              <span className="text-[11px] font-bold text-stone-600 uppercase tracking-wider">One-click synthetic test fixtures:</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleUseSample('genuine')}
                className="px-3 py-1.5 rounded-full glass-pill text-xs font-bold hover:bg-stone-100"
              >
                Genuine TechCorp Offer
              </button>
              <button
                type="button"
                onClick={() => handleUseSample('duplicate')}
                className="px-3 py-1.5 rounded-full bg-amber-500/15 text-amber-950 border border-amber-500/30 text-xs font-bold hover:bg-amber-500/25 transition-colors"
              >
                Exact Duplicate (Google)
              </button>
              <button
                type="button"
                onClick={() => handleUseSample('suspicious')}
                className="px-3 py-1.5 rounded-full bg-rose-500/15 text-rose-950 border border-rose-500/30 text-xs font-bold hover:bg-rose-500/25 transition-colors"
              >
                Suspicious (@gmail Recruiter)
              </button>
            </div>
          </div>

          {/* Optional Overrides */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Company (Optional)</label>
              <input
                type="text"
                value={companyOverride}
                onChange={(e) => setCompanyOverride(e.target.value)}
                placeholder="Auto-detected via OCR"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Job Title (Optional)</label>
              <input
                type="text"
                value={roleOverride}
                onChange={(e) => setRoleOverride(e.target.value)}
                placeholder="Auto-detected via OCR"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#ED8240]"
              />
            </div>
          </div>

          {/* Action buttons */}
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
              disabled={!file || isUploading}
              className="px-6 py-2.5 rounded-full card-canary font-black text-xs text-stone-950 transition-all flex items-center gap-2 disabled:opacity-50 hover:brightness-105 active:scale-95 shadow-sm"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-stone-900" />
                  <span>Processing Verification...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-stone-900" />
                  <span>Start Verification Pipeline</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
