// LOCATION: src/lib/measurementSource.ts   (NEW file)
// One place for how a measurement's SOURCE and STATUS are named, so every screen (profile list, detail, confirm sheet,
// checkout, preferences) shows the same thing. The three ways a measurement enters the central Customer Measurement Profile:
//   'self'            – customer entered it (Self Measurement / Upload)
//   'representative'  – recorded by a CATTERFLY Representative at a doorstep visit (Representative App)
//   'video_call'      – recorded by the support team during Video Call Assistance (synced from the same API)
import type { Measurement } from '../types';

export type MeasurementSource = 'self' | 'representative' | 'video_call';

/** Representative and video-call measurements come from the CATTERFLY team and wait for the customer's approval. */
export const isAssistedSource = (s?: MeasurementSource) => s === 'representative' || s === 'video_call';

export function sourceLabel(s?: MeasurementSource) {
  return s === 'representative' ? 'Representative-measured' : s === 'video_call' ? 'Video-call assisted' : 'Self-measured';
}
export const sourceTone = (s?: MeasurementSource): 'gold' | 'royal' => (isAssistedSource(s) ? 'gold' : 'royal');

/** 'approved' for self-entered / approved sets; 'pending_review' while the customer has not approved a team submission. */
export function statusOf(m: Pick<Measurement, 'approvalStatus'>) {
  return m.approvalStatus ?? 'approved';
}
export function statusLabel(m: Pick<Measurement, 'approvalStatus'>) {
  const s = statusOf(m);
  return s === 'pending_review' ? 'Awaiting your review' : s === 'rejected' ? 'Not approved' : 'Approved';
}
/** Only approved sets can be used for an order. */
export const isUsable = (m: Pick<Measurement, 'approvalStatus'>) => statusOf(m) === 'approved';

export function formatUpdated(m: Pick<Measurement, 'submittedAt' | 'updatedOn'>) {
  if (m.submittedAt && !Number.isNaN(new Date(m.submittedAt).getTime())) {
    return new Date(m.submittedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  return m.updatedOn || 'Date unavailable';
}