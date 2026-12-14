import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  Upload,
  Sparkles,
  CheckCircle2,
  Loader2,
  Camera,
  Image as ImageIcon,
  Clock,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { exerciseService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import { formatEnumLabel } from '../../../utils/exerciseFormatters';
import { formatDate } from '../../../utils/formatters';
import {
  compressImageToDataUrl,
  estimateDataUrlKb,
  validateExerciseRequestInput,
} from '../utils/exerciseRequestValidation';

const REQUEST_STATUS_STYLES = {
  PENDING: 'bg-[var(--warn-bg)] border-[var(--warn-border)] text-[var(--warn-ink)]',
  APPROVED: 'bg-[var(--success-bg)] border-[var(--success-border)] text-[var(--success-ink)]',
  REJECTED: 'bg-[var(--danger-bg)] border-[var(--danger-border)] text-brand-ink',
};

export function RequestExerciseModal({
  isOpen,
  initialName = '',
  initialTab = 'SUBMIT',
  onClose,
}) {
  if (!isOpen) return null;
  return (
    <RequestExerciseModalContent
      key={`${initialName}-${initialTab}`}
      initialName={initialName}
      initialTab={initialTab}
      onClose={onClose}
    />
  );
}

function RequestExerciseModalContent({ initialName = '', initialTab = 'SUBMIT', onClose }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [name, setName] = useState(initialName);
  const [targetMuscle, setTargetMuscle] = useState('');
  const [howItIsDone, setHowItIsDone] = useState('');
  const [machineImageUrl, setMachineImageUrl] = useState('');
  const [processingImage, setProcessingImage] = useState(false);
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState(null);

  const myRequestsQuery = useQuery({
    queryKey: queryKeys.exercises.myRequests(),
    enabled: activeTab === 'MINE' || Boolean(submittedRequest),
    staleTime: 30 * 1000,
    queryFn: async () => {
      const res = await exerciseService.listMyRequests();
      const list = res?.data?.requests || res?.requests || res?.data || [];
      return Array.isArray(list) ? list : [];
    },
  });

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setProcessingImage(true);
      setError('');
      setImagePreviewError(false);
      const compressed = await compressImageToDataUrl(file);
      setMachineImageUrl(compressed);
    } catch (err) {
      setError(err?.message || 'Could not process image.');
    } finally {
      setProcessingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErr = validateExerciseRequestInput({
      name,
      targetMuscle,
      howItIsDone,
      machineImageUrl,
    });
    if (validationErr) {
      setError(validationErr);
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
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.myRequests() });
    } catch (err) {
      setError(err?.message || 'Failed to submit exercise request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForAnother = () => {
    setSubmittedRequest(null);
    setName('');
    setTargetMuscle('');
    setHowItIsDone('');
    setMachineImageUrl('');
    setImagePreviewError(false);
    setError('');
    setActiveTab('SUBMIT');
  };

  const handleClose = () => {
    setSubmittedRequest(null);
    setName(initialName);
    setTargetMuscle('');
    setHowItIsDone('');
    setMachineImageUrl('');
    setImagePreviewError(false);
    setError('');
    onClose();
  };

  const compressedKb = estimateDataUrlKb(machineImageUrl);
  const myRequests = myRequestsQuery.data ?? [];

  return (
    <div
      className="fixed inset-0 z-[60] rr-modal-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-exercise-title"
        className="rr-modal w-full max-w-lg max-h-[92dvh] rounded-t-2xl sm:rounded-xl flex flex-col overflow-hidden"
      >
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-brand" />
            <h2 id="request-exercise-title" className="text-base font-semibold text-ink">
              Request Missing Exercise
            </h2>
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

        <div className="px-4 sm:px-5 pt-2.5 border-b border-line flex items-center gap-2 bg-surface-2/40">
          <button
            type="button"
            onClick={() => setActiveTab('SUBMIT')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px ${
              activeTab === 'SUBMIT'
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Submit Request
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('MINE')}
            className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer -mb-px flex items-center gap-1.5 ${
              activeTab === 'MINE'
                ? 'border-brand text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            <span>My Requests</span>
            {myRequests.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-surface-2 border border-line text-[10px] tabular-nums">
                {myRequests.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'MINE' ? (
          <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1 text-xs">
            {myRequestsQuery.isLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-muted">
                <Loader2 className="w-4 h-4 animate-spin text-brand" />
                <span>Loading your requests...</span>
              </div>
            ) : myRequestsQuery.isError ? (
              <div className="p-3.5 rounded-xl rr-alert-danger flex items-center justify-between gap-2">
                <span>{myRequestsQuery.error?.message || 'Could not load your requests.'}</span>
                <button
                  type="button"
                  onClick={() => myRequestsQuery.refetch()}
                  className="px-2.5 py-1 rounded bg-surface border border-line text-ink font-semibold cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : myRequests.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <ImageIcon className="w-8 h-8 text-muted mx-auto" />
                <p className="text-ink-2">You haven&apos;t submitted any exercise requests yet.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('SUBMIT')}
                  className="min-h-[38px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-white font-semibold cursor-pointer"
                >
                  Submit a machine or exercise
                </button>
              </div>
            ) : (
              myRequests.map((req) => {
                const statusClass =
                  REQUEST_STATUS_STYLES[req.status] ||
                  'bg-surface-2 border-line text-ink-2';
                return (
                  <div
                    key={req._id}
                    className="rounded-xl border border-line bg-surface-2 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {req.machineImageUrl ? (
                          <img
                            src={req.machineImageUrl}
                            alt={req.name}
                            className="w-12 h-12 rounded-lg object-cover border border-line bg-surface shrink-0"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg border border-line bg-surface flex items-center justify-center text-muted shrink-0">
                            <ImageIcon className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-ink truncate">{req.name}</div>
                          <div className="text-[11px] text-muted mt-0.5">
                            Target: <span className="text-ink-2">{req.targetMuscle}</span>
                          </div>
                          {req.createdAt && (
                            <div className="text-[10px] text-muted flex items-center gap-1 mt-0.5">
                              <Clock className="w-3 h-3" />
                              {formatDate(req.createdAt)}
                            </div>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border shrink-0 ${statusClass}`}
                      >
                        {req.status || 'PENDING'}
                      </span>
                    </div>

                    {req.aiAnalysis?.analysisSummary && (
                      <p className="text-ink-2 leading-relaxed border-t border-line pt-2">
                        <span className="font-semibold text-ink">AI Analysis: </span>
                        {req.aiAnalysis.analysisSummary}
                      </p>
                    )}
                    {req.adminNotes && (
                      <p className="text-[11px] text-ink-2 bg-surface border border-line rounded-lg px-2.5 py-1.5">
                        <span className="font-semibold text-ink">Admin note: </span>
                        {req.adminNotes}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : submittedRequest ? (
          <div className="p-5 space-y-4 overflow-y-auto">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)]">
              <CheckCircle2 className="w-5 h-5 text-brand shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-sm font-semibold text-ink">
                  Submitted &amp; Analyzed by AI for Admin Review
                </div>
                <p className="text-xs text-ink-2">
                  Our AI analyzed your machine photo and instructions and prepared a structured form for the admin team.
                </p>
              </div>
            </div>

            {submittedRequest.aiAnalysis && (
              <div className="rounded-xl border border-line bg-surface-2 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">AI Analysis Summary</span>
                  {submittedRequest.aiAnalysis.confidence != null && (
                    <span className="text-[11px] font-mono text-muted">
                      Confidence: {Math.round(Number(submittedRequest.aiAnalysis.confidence) * 100)}%
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 text-ink-2">
                  <div>
                    <span className="text-muted">Name:</span>{' '}
                    <strong className="text-ink">{submittedRequest.aiAnalysis.canonicalName || submittedRequest.name}</strong>
                  </div>
                  <div>
                    <span className="text-muted">Primary:</span>{' '}
                    {submittedRequest.aiAnalysis.primaryMuscle || submittedRequest.targetMuscle}
                  </div>
                  <div>
                    <span className="text-muted">Equipment:</span>{' '}
                    {formatEnumLabel(submittedRequest.aiAnalysis.equipmentRequired, 'Machines')}
                  </div>
                  <div>
                    <span className="text-muted">Laterality:</span>{' '}
                    {formatEnumLabel(submittedRequest.aiAnalysis.laterality, 'Bilateral')}
                  </div>
                  {submittedRequest.aiAnalysis.exerciseType && (
                    <div>
                      <span className="text-muted">Type:</span>{' '}
                      {formatEnumLabel(submittedRequest.aiAnalysis.exerciseType)}
                    </div>
                  )}
                  {submittedRequest.aiAnalysis.mechanics && (
                    <div>
                      <span className="text-muted">Mechanics:</span>{' '}
                      {formatEnumLabel(submittedRequest.aiAnalysis.mechanics)}
                    </div>
                  )}
                  {submittedRequest.aiAnalysis.machineIdentified && (
                    <div className="col-span-2">
                      <span className="text-muted">Machine Identified:</span>{' '}
                      {submittedRequest.aiAnalysis.machineIdentified}
                    </div>
                  )}
                </div>
                {submittedRequest.aiAnalysis.analysisSummary && (
                  <p className="text-ink-2 pt-2 border-t border-line leading-relaxed">
                    {submittedRequest.aiAnalysis.analysisSummary}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('MINE')}
                className="flex-1 min-h-[42px] rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink text-xs font-semibold cursor-pointer"
              >
                View My Requests
              </button>
              <button
                type="button"
                onClick={handleResetForAnother}
                className="flex-1 min-h-[42px] rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink text-xs font-semibold cursor-pointer"
              >
                Submit Another
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 min-h-[42px] rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
            {error && (
              <div className="p-3 rounded-lg rr-alert-danger text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <label className="block space-y-1 text-xs font-medium text-ink-2">
              Exercise Name *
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
              Target Muscle *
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
              How It&apos;s Done (Instructions) *
              <textarea
                required
                minLength={10}
                maxLength={2000}
                rows={3}
                value={howItIsDone}
                onChange={(e) => setHowItIsDone(e.target.value)}
                placeholder="Describe setup, grip/stance, seat adjustment, and movement execution..."
                className="w-full mt-1 bg-input border border-line-strong rounded-lg p-3 text-sm text-ink focus:outline-none focus:border-brand"
              />
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-ink-2">
                <span>Picture of the Machine / Equipment *</span>
                {compressedKb && (
                  <span className="text-[11px] font-mono text-[var(--success-ink)]">
                    Compressed (~{compressedKb} KB)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="min-h-[40px] px-3.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-semibold text-ink inline-flex items-center gap-2 cursor-pointer">
                  {processingImage ? (
                    <Loader2 className="w-4 h-4 animate-spin text-brand" />
                  ) : (
                    <Upload className="w-4 h-4 text-brand" />
                  )}
                  <span>{processingImage ? 'Compressing...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    disabled={processingImage}
                    className="hidden"
                  />
                </label>

                <label className="min-h-[40px] px-3.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-xs font-semibold text-ink inline-flex items-center gap-2 cursor-pointer sm:hidden">
                  <Camera className="w-4 h-4 text-brand" />
                  <span>Take Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileSelect}
                    disabled={processingImage}
                    className="hidden"
                  />
                </label>

                <span className="text-[11px] text-muted">or paste image URL below</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={machineImageUrl}
                  onChange={(e) => {
                    setMachineImageUrl(e.target.value);
                    setImagePreviewError(false);
                  }}
                  placeholder="https://... or upload photo above"
                  className="flex-1 min-h-[40px] bg-input border border-line-strong rounded-lg px-3 text-xs text-ink focus:outline-none focus:border-brand"
                />
                {machineImageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setMachineImageUrl('');
                      setImagePreviewError(false);
                    }}
                    aria-label="Clear photo"
                    title="Clear photo"
                    className="min-h-[40px] min-w-[40px] rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-muted hover:text-brand-ink flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              {machineImageUrl && (
                <div className="flex items-center gap-3">
                  {imagePreviewError ? (
                    <div className="px-3 py-2 rounded-lg border border-line bg-surface-2 text-[11px] text-brand-ink">
                      Could not preview this image URL. Check that it points directly to an image.
                    </div>
                  ) : (
                    <div className="relative w-28 h-28 rounded-lg overflow-hidden border border-line bg-surface-2">
                      <img
                        src={machineImageUrl}
                        alt="Machine preview"
                        className="w-full h-full object-cover"
                        onError={() => setImagePreviewError(true)}
                      />
                    </div>
                  )}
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
                disabled={submitting || processingImage}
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
