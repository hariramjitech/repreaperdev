import React, { useEffect, useState } from 'react';
import { X, Upload, Sparkles, CheckCircle2, Loader2, Camera } from 'lucide-react';
import { exerciseService } from '../../../services/api';

function compressImageToDataUrl(file, maxDim = 900) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function RequestExerciseModal({ isOpen, initialName = '', onClose }) {
  const [name, setName] = useState(initialName);
  const [targetMuscle, setTargetMuscle] = useState('');
  const [howItIsDone, setHowItIsDone] = useState('');
  const [machineImageUrl, setMachineImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
    }
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setError('');
      const compressed = await compressImageToDataUrl(file);
      setMachineImageUrl(compressed);
    } catch (err) {
      setError(err?.message || 'Could not process image.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedUrl = machineImageUrl.trim();
    if (!name.trim() || !targetMuscle.trim() || !howItIsDone.trim() || !trimmedUrl) {
      setError('Please provide the exercise name, target muscle, instructions, and a machine/equipment photo.');
      return;
    }
    if (!/^(https?:\/\/|data:image\/)/i.test(trimmedUrl)) {
      setError('Please upload a photo or provide a valid http(s) image URL.');
      return;
    }
    if (trimmedUrl.length > 500000) {
      setError('Image data is too large. Please upload a smaller image or paste an http(s) URL.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await exerciseService.submitRequest({
        name: name.trim(),
        targetMuscle: targetMuscle.trim(),
        howItIsDone: howItIsDone.trim(),
        machineImageUrl: machineImageUrl.trim(),
      });
      const reqDoc = res?.data?.request || res?.request || res?.data;
      setSubmittedRequest(reqDoc);
    } catch (err) {
      setError(err?.message || 'Failed to submit exercise request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmittedRequest(null);
    setName(initialName);
    setTargetMuscle('');
    setHowItIsDone('');
    setMachineImageUrl('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] rr-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="rr-modal w-full max-w-lg max-h-[92dvh] rounded-t-2xl sm:rounded-xl flex flex-col overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand" />
            <h2 className="text-base font-semibold text-ink">Request Missing Exercise</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-muted hover:text-ink cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submittedRequest ? (
          <div className="p-5 space-y-4 overflow-y-auto">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)]">
              <CheckCircle2 className="w-5 h-5 text-brand shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-sm font-semibold text-ink">
                  Submitted & Analyzed by AI for Admin Review
                </div>
                <p className="text-xs text-ink-2">
                  Our AI analyzed your machine photo and instructions and prepared a structured form for the admin team.
                </p>
              </div>
            </div>

            {submittedRequest.aiAnalysis && (
              <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2 text-xs">
                <div className="font-semibold text-ink">AI Generated Form Preview</div>
                <div className="grid grid-cols-2 gap-2 text-ink-2">
                  <div><span className="text-muted">Name:</span> {submittedRequest.aiAnalysis.canonicalName}</div>
                  <div><span className="text-muted">Primary:</span> {submittedRequest.aiAnalysis.primaryMuscle}</div>
                  <div><span className="text-muted">Equipment:</span> {submittedRequest.aiAnalysis.equipmentRequired}</div>
                  <div><span className="text-muted">Laterality:</span> {submittedRequest.aiAnalysis.laterality}</div>
                </div>
                {submittedRequest.aiAnalysis.analysisSummary && (
                  <p className="text-ink-2 pt-1 border-t border-line">
                    {submittedRequest.aiAnalysis.analysisSummary}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleClose}
              className="w-full min-h-[42px] rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
            {error && <div className="p-3 rounded-lg rr-alert-danger text-xs">{error}</div>}

            <label className="block space-y-1 text-xs font-medium text-ink-2">
              Exercise Name
              <input
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pendulum Squat Machine"
                className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3 text-sm text-ink focus:outline-none focus:border-brand"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-ink-2">
              Target Muscle
              <input
                required
                minLength={2}
                maxLength={120}
                value={targetMuscle}
                onChange={(e) => setTargetMuscle(e.target.value)}
                placeholder="e.g. Quadriceps, Glutes"
                className="w-full min-h-[42px] mt-1 bg-input border border-line-strong rounded-lg px-3 text-sm text-ink focus:outline-none focus:border-brand"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-ink-2">
              How It&apos;s Done (Instructions)
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={3}
                value={howItIsDone}
                onChange={(e) => setHowItIsDone(e.target.value)}
                placeholder="Describe setup, grip/stance, and movement execution..."
                className="w-full mt-1 bg-input border border-line-strong rounded-lg p-3 text-sm text-ink focus:outline-none focus:border-brand"
              />
            </label>

            <div className="space-y-2">
              <div className="text-xs font-medium text-ink-2">Picture of the Machine / Equipment</div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="min-h-[42px] px-4 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-semibold text-ink inline-flex items-center gap-2 cursor-pointer">
                  <Camera className="w-4 h-4 text-brand" />
                  <span>Upload Photo</span>
                  <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
                </label>
                <span className="text-[11px] text-muted">or paste image URL below</span>
              </div>
              <input
                type="text"
                value={machineImageUrl}
                onChange={(e) => setMachineImageUrl(e.target.value)}
                placeholder="https://... or upload photo above"
                className="w-full min-h-[40px] bg-input border border-line-strong rounded-lg px-3 text-xs text-ink focus:outline-none focus:border-brand"
              />
              {machineImageUrl && (
                <div className="relative w-28 h-28 rounded-lg overflow-hidden border border-line bg-surface-2">
                  <img src={machineImageUrl} alt="Machine preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-line">
              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                className="min-h-[42px] px-4 rounded-lg border border-line bg-surface-2 text-xs font-semibold text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[42px] px-5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>{submitting ? 'Analyzing with AI...' : 'Submit & Analyze'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default RequestExerciseModal;
