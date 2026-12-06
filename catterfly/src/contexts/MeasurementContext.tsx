// LOCATION: src/contexts/MeasurementContext.tsx   (REPLACE the existing file)
// CHANGE (notification links): every appointment / video-call notification now opens its own status page when tapped
//         (/appointment-confirmed?id=… for doorstep visits, /video-call-measurement?id=… for video calls).
// CHANGE (Video Call Assistance requirements): a video-call request is now a SUPPORT TICKET, not an instant booking.
//         - every video request gets a unique ticket ID (VC-YYYYMMDD-XXXXX), saved on the booking and sent to the admin/support team
//         - it starts as 'pending' (was auto-approved); the admin / support team reviews it and schedules the assistance
//         - the customer's preferred date + slot are kept (preferredDate / preferredSlot); the admin's scheduled date / slot / meeting
//           link replace date / timeSlot once approved
//         - ticket + appointment status changes (received -> scheduled | not accepted) reach the customer as notifications
//         Doorstep (Representative) bookings behave exactly as before.
// CHANGE (Measurement Profile requirements): measurements recorded during a VIDEO CALL (source 'video_call') now flow into the same
//         centralised profile as self-entered and Representative ones — same sync, same customer approval, same version history.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { GarmentType, Measurement, MeasurementVersion } from '../types';
import { useNotifications } from './NotificationContext';
import { useUser } from './UserContext';
import { isAssistedSource } from '../lib/measurementSource';
import type { SafetyAckRecord } from '../data/legalPolicies';

/** Every doorstep (in-person) appointment is reviewed by the admin: pending -> approved | rejected. */
export type BookingStatus = 'pending' | 'approved' | 'rejected';

/** >>> Put the Admin panel API base URL here (leave '' until it is ready — the app then works offline / in demo mode) <<<
 *  The app POSTs each new appointment to  `${ADMIN_API_URL}/appointments`  (admin gets the notification + exact address)
 *  and polls  GET `${ADMIN_API_URL}/appointments/:id`  ->  { "status": "approved" | "rejected" | "pending", "reason"?: string }  */
const ADMIN_API_URL = '';
const STATUS_POLL_MS = 15000;

/**
 * Representative measurement sync.
 * Configure this to the same API used by the Representative/Admin app.
 * Expected GET response (only approved records are imported):
 *   { measurements: [{ id, customerId, name?, garment, values, status: 'submitted'|'pending_review', submittedAt?, measurementDate?, representativeId?, representativeName? }] }
 * The customer must approve a representative submission in the Customer App before it becomes the approved set.
 * The API must return records only for the requested authenticated customer.
 */
const MEASUREMENT_API_URL = ''; // e.g. https://api.catterfly.in
const MEASUREMENT_SYNC_MS = 20000;
const VALID_GARMENTS: GarmentType[] = ['top', 'chudi', 'blouse', 'pant'];

export interface Booking {
  id: string;
  /** Admin decision. Doorstep bookings AND video-call tickets start as 'pending'; the admin / support team approves (schedules) or rejects. */
  status: BookingStatus;
  /** Why the admin rejected it (shown to the customer). */
  rejectionReason?: string;
  reviewedAt?: number;
  date: string;
  timeSlot: string;
  pincode?: string;
  address?: string;
  /** Structured address (house no, building, street, area, city, state, PIN, landmark, instructions) for the representative / admin app. */
  addressDetails?: {
    doorNo: string;
    building: string;
    street: string;
    area: string;
    city: string;
    state: string;
    pincode: string;
    landmark: string;
    instructions?: string;
  };
  mode?: 'in-person' | 'video';
  /** Video Call Assistance only: unique support ticket ID shown to the customer and used by the admin / support team. */
  ticketId?: string;
  /** Video Call Assistance only: what the customer asked for (kept even if the admin schedules a different time). */
  preferredDate?: string;
  preferredSlot?: string;
  /** Video Call Assistance only: optional note from the customer (what they need help with). */
  requestNote?: string;
  /** Video Call Assistance only: set by the admin / support team when they schedule the call. */
  scheduledDate?: string;
  scheduledSlot?: string;
  meetingLink?: string;
  clientName?: string;
  contactNumber?: string;
  /** Stable customer account ID passed to the Representative App. */
  customerId?: string;
  /** In-person visits only: the customer's individual safety acknowledgements (statuses, versions, timestamps) — sent to admin / Representative app. */
  safetyAcknowledgement?: SafetyAckRecord;
  createdAt: number;
}

// What callers pass in — id/createdAt/status are generated internally
export type BookingInput = Omit<Booking, 'safetyAcknowledgement' | 'id' | 'createdAt' | 'status' | 'rejectionReason' | 'reviewedAt' | 'ticketId' | 'preferredDate' | 'preferredSlot' | 'scheduledDate' | 'scheduledSlot' | 'meetingLink'> & {
  /** visitRequestId is filled in here with the new booking id */
  safetyAcknowledgement?: Omit<SafetyAckRecord, 'visitRequestId'>;
};

interface MeasurementState {
  savedMeasurements: Measurement[];
  booking: Booking | null;
  bookings: Booking[];
  /** Creates the appointment (doorstep ones wait for admin approval) and returns its id. */
  bookAppointment: (b: BookingInput) => string;
  /** Record the admin's decision. Called automatically by the status polling, or call it yourself from a push notification. */
  setBookingStatus: (id: string, status: BookingStatus, reason?: string, schedule?: { date?: string; timeSlot?: string; meetingLink?: string }) => void;
  updateBooking: (id: string, updates: Partial<Omit<Booking, 'id' | 'createdAt'>>) => void;
  deleteBooking: (id: string) => void;
  saveSelfMeasurement: (values: Record<string, number>, name?: string, garment?: GarmentType) => void;
  updateMeasurement: (id: string, values: Record<string, number>, name?: string, garment?: GarmentType) => void;
  approveRepresentativeMeasurement: (id: string) => void;
  rejectRepresentativeMeasurement: (id: string) => void;
  removeMeasurement: (id: string) => void;
  getMeasurement: (id: string) => Measurement | undefined;
  /** Saved measurements of one garment category (Top, Chudi / Salwar, Blouse, Bottom Wear), newest first. */
  getMeasurementsByGarment: (garment: GarmentType) => Measurement[];
  /** Measurements the customer has confirmed for the order being booked (at most one per category). */
  confirmedMeasurements: Measurement[];
  /** Customer confirms a saved measurement for the current order. Replaces any other confirmed one of the same category. */
  confirmMeasurement: (id: string) => void;
  unconfirmMeasurement: (id: string) => void;
  clearConfirmedMeasurements: () => void;
}

const MeasurementContext = createContext<MeasurementState | undefined>(undefined);

/** Unique support-ticket ID for a Video Call Assistance request, e.g. VC-20261201-K7Q2X. Re-rolled if it ever clashes. */
function makeTicketId(existing: Booking[]) {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const used = new Set(existing.map((b) => b.ticketId));
  let id = '';
  do {
    id = `VC-${ymd}-${Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0')}`;
  } while (used.has(id));
  return id;
}

function todayLabel() {
  return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function MeasurementProvider({ children }: { children: ReactNode }) {
  const { addNotification } = useNotifications();
  const { user } = useUser();
  const receivedRepresentativeIds = useRef<Set<string>>(new Set());
  const [savedMeasurements, setSavedMeasurements] = useState<Measurement[]>([
    {
      id: 'm1',
      name: 'My Measurements',
      updatedOn: '12 May 2025',
      values: { bust: 36, waist: 30, hip: 38, shoulder: 14, sleeveLength: 18 },
    },
  ]);

  // Pull completed measurements submitted by the Representative App.
  // The customerId in the URL and each record is checked before accepting a measurement.
  useEffect(() => {
    const customerId = user.customerId;
    if (!MEASUREMENT_API_URL || !customerId) return;

    let cancelled = false;
    const syncRepresentativeMeasurements = async () => {
      try {
        const response = await fetch(
          `${MEASUREMENT_API_URL}/customers/${encodeURIComponent(customerId)}/measurements?source=representative,video_call`,
          { headers: { Accept: 'application/json' } },
        );
        if (!response.ok) return;
        const payload = await response.json();
        const rows = Array.isArray(payload) ? payload : payload?.measurements;
        if (!Array.isArray(rows) || cancelled) return;

        const incoming: Measurement[] = [];
        for (const row of rows) {
          const id = String(row?.id ?? row?.measurementId ?? '');
          const ownerId = String(row?.customerId ?? '');
          const values = row?.values;
          const garment = row?.garment as GarmentType;
          const rowSource = ['video_call', 'video'].includes(String(row?.source)) ? 'video_call' : 'representative'; // team-recorded: doorstep visit or video call
          const isReviewable = ['submitted', 'pending_review', 'approved'].includes(String(row?.status)) || row?.approved === true;
          if (!id || ownerId !== customerId || !VALID_GARMENTS.includes(garment) || !isReviewable) continue;
          if (!values || typeof values !== 'object' || Array.isArray(values)) continue;
          const numericValues: Record<string, number> = {};
          for (const [key, value] of Object.entries(values)) {
            const n = Number(value);
            if (Number.isFinite(n) && n > 0) numericValues[key] = n;
          }
          if (!Object.keys(numericValues).length || receivedRepresentativeIds.current.has(id)) continue;
          receivedRepresentativeIds.current.add(id);
          incoming.push({
            id,
            name: typeof row.name === 'string' && row.name.trim() ? row.name : `${garment} measurement`,
            updatedOn: row.submittedAt ? new Date(row.submittedAt).toLocaleDateString() : todayLabel(),
            values: numericValues,
            garment,
            source: rowSource,
            customerId,
            representativeName: typeof row.representativeName === 'string' ? row.representativeName : undefined,
            representativeId: typeof row.representativeId === 'string' ? row.representativeId : undefined,
            measurementDate: typeof row.measurementDate === 'string' ? row.measurementDate : (typeof row.submittedAt === 'string' ? row.submittedAt : new Date().toISOString()),
            submittedAt: typeof row.submittedAt === 'string' ? row.submittedAt : new Date().toISOString(),
            version: 1,
            history: [],
            approvalStatus: 'pending_review',
          });
        }

        if (incoming.length && !cancelled) {
          setSavedMeasurements((prev) => {
            const existing = new Set(prev.map((measurement) => measurement.id));
            return [...incoming.filter((measurement) => !existing.has(measurement.id)), ...prev];
          });
          incoming.forEach((measurement) => addNotification({
            title: 'Review your new measurements',
            body: `${measurement.garment} measurements ${measurement.source === 'video_call' ? 'recorded during your video call' : 'submitted by your CATTERFLY Representative'} are ready for your review. Approve them in My Profile to make them your latest approved set.`,
            type: 'system',
          }));
        }
      } catch {
        // Offline or API unavailable; the next sync interval retries.
      }
    };

    syncRepresentativeMeasurements();
    const timer = setInterval(syncRepresentativeMeasurements, MEASUREMENT_SYNC_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user.customerId, addNotification]);

  // `bookings` holds every appointment ever scheduled (most recent first).
  // `booking` is kept in sync as the most recently booked one, for any
  // existing code that reads a single booking instead of the list.
  const [bookings, setBookings] = useState<Booking[]>([]);
  // latest bookings, for the status polling + notifications
  const bookingsRef = useRef<Booking[]>([]);
  bookingsRef.current = bookings;
  const booking = bookings[0] ?? null;

  const bookAppointment = (b: BookingInput): string => {
    const isVideo = b.mode === 'video';
    const bookingId = `b${Date.now()}`;
    const newBooking: Booking = {
      ...b,
      id: bookingId,
      safetyAcknowledgement: b.safetyAcknowledgement ? { ...b.safetyAcknowledgement, visitRequestId: bookingId } : undefined,
      // video requests get a support ticket ID and keep the customer's preferred slot
      ticketId: isVideo ? makeTicketId(bookingsRef.current) : undefined,
      preferredDate: isVideo ? b.date : undefined,
      preferredSlot: isVideo ? b.timeSlot : undefined,
      // doorstep visits AND video requests are reviewed / scheduled by the admin team first
      status: 'pending',
      createdAt: Date.now(),
    };
    setBookings((prev) => [newBooking, ...prev]);

    if (isVideo) {
      addNotification({
        title: 'Video call request received',
        body: `Ticket ${newBooking.ticketId} — our support team will review your request for ${b.date}, ${b.timeSlot} and schedule your assistance.`,
        type: 'system',
        link: `/video-call-measurement?id=${newBooking.id}`,
      });
    } else {
      addNotification({
        title: 'Appointment request sent',
        body: `We're checking your address for ${b.date}, ${b.timeSlot}. We'll let you know once it's approved.`,
        type: 'system',
        link: `/appointment-confirmed?id=${newBooking.id}`,
        titleKey: 'notifApptRequestedTitle',
        bodyKey: 'notifApptRequestedBody',
        params: { date: b.date, slot: b.timeSlot },
      });
    }
    // send it to the admin / support panel (doorstep: exact address; video: ticket ID + preferred slot) — fire-and-forget
    if (ADMIN_API_URL) {
      fetch(`${ADMIN_API_URL}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBooking),
      }).catch(() => {});
    }
    return newBooking.id;
  };

  const setBookingStatus = useCallback(
    (id: string, status: BookingStatus, reason?: string, schedule?: { date?: string; timeSlot?: string; meetingLink?: string }) => {
      const cur = bookingsRef.current.find((x) => x.id === id);
      const isVideo = cur?.mode === 'video';
      setBookings((prev) =>
        prev.map((x) => {
          if (x.id !== id || x.status === status) return x;
          const next: Booking = { ...x, status, rejectionReason: status === 'rejected' ? reason : undefined, reviewedAt: Date.now() };
          // video: the admin / support team schedules the call — their date, slot and link replace the customer's preference
          if (x.mode === 'video' && status === 'approved') {
            next.date = schedule?.date || x.date;
            next.timeSlot = schedule?.timeSlot || x.timeSlot;
            next.scheduledDate = next.date;
            next.scheduledSlot = next.timeSlot;
            next.meetingLink = schedule?.meetingLink;
          }
          return next;
        }),
      );
      if (!cur || cur.status === status || status === 'pending') return;
      if (isVideo) {
        const when = `${schedule?.date || cur.date}, ${schedule?.timeSlot || cur.timeSlot}`;
        addNotification(
          status === 'approved'
            ? { title: 'Video call scheduled', body: `Ticket ${cur.ticketId}: your video call assistance is scheduled for ${when}.`, type: 'system', link: `/video-call-measurement?id=${cur.id}` }
            : { title: 'Video call request not accepted', body: `Ticket ${cur.ticketId}: we couldn't schedule your request.${reason ? ` ${reason}` : ''} Your fee will be refunded.`, type: 'system', link: `/video-call-measurement?id=${cur.id}` },
        );
        return;
      }
      addNotification(
        status === 'approved'
          ? {
              title: 'Appointment confirmed',
              body: `Your doorstep measurement is confirmed for ${cur.date}, ${cur.timeSlot}.`,
              type: 'system',
              link: `/appointment-confirmed?id=${cur.id}`,
              titleKey: 'notifApptApprovedTitle',
              bodyKey: 'notifDoorstepBookedBody',
              params: { date: cur.date, slot: cur.timeSlot },
            }
          : {
              title: 'Appointment not accepted',
              body: `We couldn't accept your appointment for ${cur.date}, ${cur.timeSlot}. Your fee will be refunded.`,
              type: 'system',
              link: `/appointment-confirmed?id=${cur.id}`,
              titleKey: 'notifApptRejectedTitle',
              bodyKey: 'notifApptRejectedBody',
              params: { date: cur.date, slot: cur.timeSlot },
            },
      );
    },
    [addNotification],
  );

  // While a doorstep request or video-call ticket is waiting, ask the admin panel for the decision / schedule.
  //   GET /appointments/:id -> { status, reason?, scheduledDate?, scheduledSlot?, meetingLink? }  (the three schedule fields are for video tickets)
  const hasPending = bookings.some((x) => x.status === 'pending');
  useEffect(() => {
    if (!ADMIN_API_URL || !hasPending) return;
    const tick = async () => {
      for (const x of bookingsRef.current.filter((y) => y.status === 'pending')) {
        try {
          const res = await fetch(`${ADMIN_API_URL}/appointments/${x.id}`);
          const json = await res.json();
          if (json?.status === 'approved' || json?.status === 'rejected') setBookingStatus(x.id, json.status, json.reason, { date: json.scheduledDate, timeSlot: json.scheduledSlot, meetingLink: json.meetingLink });
        } catch {
          // offline — try again on the next tick
        }
      }
    };
    const timer = setInterval(tick, STATUS_POLL_MS);
    return () => clearInterval(timer);
  }, [hasPending, setBookingStatus]);

  const updateBooking = (id: string, updates: Partial<Omit<Booking, 'id' | 'createdAt'>>) =>
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...updates } : b))
    );

  const deleteBooking = (id: string) =>
    setBookings((prev) => prev.filter((b) => b.id !== id));

  // Every edit creates an immutable previous-version snapshot before changing current values.
  const saveSelfMeasurement = (values: Record<string, number>, name?: string, garment?: GarmentType) =>
    setSavedMeasurements((prev) => {
      const now = new Date().toISOString();
      const resolvedName = name?.trim() ? name.trim() : `Measurement ${prev.length + 1}`;
      // Re-entering the same named garment profile creates a new version, not a silent overwrite.
      const existingIndex = prev.findIndex((m) => m.garment === garment && m.name.trim().toLowerCase() === resolvedName.toLowerCase());
      if (existingIndex >= 0) {
        const existing = prev[existingIndex];
        const snapshot: MeasurementVersion = {
          version: existing.version ?? 1,
          values: { ...existing.values },
          source: existing.source ?? 'self',
          measurementDate: existing.measurementDate ?? existing.submittedAt ?? now,
          lastUpdatedAt: existing.submittedAt ?? now,
          representativeId: existing.representativeId,
          representativeName: existing.representativeName,
          approvalStatus: existing.approvalStatus ?? 'approved',
        };
        const updated: Measurement = {
          ...existing,
          values: { ...values },
          source: 'self',
          customerId: user.customerId || existing.customerId,
          representativeId: undefined,
          representativeName: undefined,
          measurementDate: now,
          submittedAt: now,
          updatedOn: new Date(now).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
          version: (existing.version ?? 1) + 1,
          history: [snapshot, ...(existing.history ?? [])],
          approvalStatus: 'approved',
        };
        return prev.map((m, index) => index === existingIndex ? updated : m);
      }
      return [...prev, {
        id: `m${Date.now()}`,
        name: resolvedName,
        updatedOn: new Date(now).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
        values: { ...values },
        garment,
        source: 'self',
        customerId: user.customerId || undefined,
        measurementDate: now,
        submittedAt: now,
        version: 1,
        history: [],
        approvalStatus: 'approved',
      }];
    });

  const updateMeasurement = (id: string, values: Record<string, number>, name?: string, garment?: GarmentType) =>
    setSavedMeasurements((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const now = new Date().toISOString();
        const previousVersion: MeasurementVersion = {
          version: m.version ?? 1,
          values: { ...m.values },
          source: m.source ?? 'self',
          measurementDate: m.measurementDate ?? m.submittedAt ?? now,
          lastUpdatedAt: m.submittedAt ?? now,
          representativeId: m.representativeId,
          representativeName: m.representativeName,
          approvalStatus: m.approvalStatus ?? 'approved',
        };
        return {
          ...m,
          values: { ...values },
          name: name?.trim() ? name.trim() : m.name,
          garment: garment ?? m.garment,
          source: 'self',
          representativeId: undefined,
          representativeName: undefined,
          updatedOn: new Date(now).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
          measurementDate: now,
          submittedAt: now,
          version: (m.version ?? 1) + 1,
          history: [previousVersion, ...(m.history ?? [])],
          approvalStatus: 'approved',
        };
      })
    );

  const approveRepresentativeMeasurement = (id: string) => {
    setSavedMeasurements((prev) => {
      const incoming = prev.find((m) => m.id === id && isAssistedSource(m.source));
      if (!incoming) return prev;
      const previousApproved = prev
        .filter((m) => m.id !== id && m.garment === incoming.garment && m.approvalStatus !== 'pending_review' && m.approvalStatus !== 'rejected')
        .sort((a, b) => new Date(b.submittedAt ?? 0).getTime() - new Date(a.submittedAt ?? 0).getTime())[0];
      if (!previousApproved) return prev.map((m) => m.id === id ? { ...m, approvalStatus: 'approved' } : m);
      const now = incoming.submittedAt ?? new Date().toISOString();
      const priorSnapshot: MeasurementVersion = {
        version: previousApproved.version ?? 1,
        values: { ...previousApproved.values },
        source: previousApproved.source ?? 'self',
        measurementDate: previousApproved.measurementDate ?? previousApproved.submittedAt ?? now,
        lastUpdatedAt: previousApproved.submittedAt ?? now,
        representativeId: previousApproved.representativeId,
        representativeName: previousApproved.representativeName,
        approvalStatus: previousApproved.approvalStatus ?? 'approved',
      };
      return prev.map((m) => {
        if (m.id === id) return { ...m, approvalStatus: 'approved', version: (previousApproved.version ?? 1) + 1, history: [priorSnapshot, ...(m.history ?? [])] };
        return m;
      });
    });
    addNotification({ title: 'Measurements approved', body: 'Your CATTERFLY-recorded profile is now marked as your latest approved measurement set. The previous values are retained in version history.', type: 'system' });
  };

  const rejectRepresentativeMeasurement = (id: string) => {
    setSavedMeasurements((prev) => prev.map((m) => m.id === id && isAssistedSource(m.source)
      ? { ...m, approvalStatus: 'rejected' }
      : m));
    addNotification({ title: 'Previous approved measurements kept', body: 'The new submission was not approved. Your previous approved measurements remain unchanged.', type: 'system' });
  };

  const removeMeasurement = (id: string) => {
    setSavedMeasurements((prev) => prev.filter((m) => m.id !== id));
    setConfirmedIds((prev) => prev.filter((x) => x !== id));
  };

  const getMeasurement = (id: string) => savedMeasurements.find((m) => m.id === id);

  const getMeasurementsByGarment = (garment: GarmentType) =>
    savedMeasurements.filter((m) => m.garment === garment).sort((a, b) => {
      const time = (m: Measurement) => m.submittedAt ? new Date(m.submittedAt).getTime() : 0;
      return time(b) - time(a);
    });

  // Saved measurements are only used for an order after the customer confirms them.
  const [confirmedIds, setConfirmedIds] = useState<string[]>([]);
  const confirmedMeasurements = savedMeasurements.filter((m) => confirmedIds.includes(m.id));
  const confirmMeasurement = (id: string) =>
    setConfirmedIds((prev) => {
      const target = savedMeasurements.find((m) => m.id === id);
      if (!target) return prev;
      // one confirmed measurement per category
      const kept = prev.filter((x) => savedMeasurements.find((m) => m.id === x)?.garment !== target.garment);
      return [...kept, id];
    });
  const unconfirmMeasurement = (id: string) => setConfirmedIds((prev) => prev.filter((x) => x !== id));
  const clearConfirmedMeasurements = () => setConfirmedIds([]);

  return (
    <MeasurementContext.Provider
      value={{
        savedMeasurements,
        booking,
        bookings,
        bookAppointment,
        setBookingStatus,
        updateBooking,
        deleteBooking,
        saveSelfMeasurement,
        updateMeasurement,
        approveRepresentativeMeasurement,
        rejectRepresentativeMeasurement,
        removeMeasurement,
        getMeasurement,
        getMeasurementsByGarment,
        confirmedMeasurements,
        confirmMeasurement,
        unconfirmMeasurement,
        clearConfirmedMeasurements,
      }}
    >
      {children}
    </MeasurementContext.Provider>
  );
}

export function useMeasurement() {
  const ctx = useContext(MeasurementContext);
  if (!ctx) throw new Error('useMeasurement must be used within MeasurementProvider');
  return ctx;
}