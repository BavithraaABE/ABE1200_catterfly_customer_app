// LOCATION: src/contexts/MeasurementContext.tsx   (REPLACE the existing file)
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { GarmentType, Measurement } from '../types';
import { useNotifications } from './NotificationContext'; // NEW

/** Every doorstep (in-person) appointment is reviewed by the admin: pending -> approved | rejected. */
export type BookingStatus = 'pending' | 'approved' | 'rejected';

/** >>> Put the Admin panel API base URL here (leave '' until it is ready — the app then works offline / in demo mode) <<<
 *  The app POSTs each new appointment to  `${ADMIN_API_URL}/appointments`  (admin gets the notification + exact address)
 *  and polls  GET `${ADMIN_API_URL}/appointments/:id`  ->  { "status": "approved" | "rejected" | "pending", "reason"?: string }  */
const ADMIN_API_URL = '';
const STATUS_POLL_MS = 15000;

export interface Booking {
  id: string;
  /** Admin decision. Doorstep bookings start as 'pending'; video calls are auto-approved. */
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
  clientName?: string;
  contactNumber?: string;
  createdAt: number;
}

// What callers pass in — id/createdAt/status are generated internally
export type BookingInput = Omit<Booking, 'id' | 'createdAt' | 'status' | 'rejectionReason' | 'reviewedAt'>;

interface MeasurementState {
  savedMeasurements: Measurement[];
  booking: Booking | null;
  bookings: Booking[];
  /** Creates the appointment (doorstep ones wait for admin approval) and returns its id. */
  bookAppointment: (b: BookingInput) => string;
  /** Record the admin's decision. Called automatically by the status polling, or call it yourself from a push notification. */
  setBookingStatus: (id: string, status: BookingStatus, reason?: string) => void;
  updateBooking: (id: string, updates: Partial<Omit<Booking, 'id' | 'createdAt'>>) => void;
  deleteBooking: (id: string) => void;
  saveSelfMeasurement: (values: Record<string, number>, name?: string, garment?: GarmentType) => void;
  updateMeasurement: (id: string, values: Record<string, number>, name?: string, garment?: GarmentType) => void;
  removeMeasurement: (id: string) => void;
  getMeasurement: (id: string) => Measurement | undefined;
}

const MeasurementContext = createContext<MeasurementState | undefined>(undefined);

function todayLabel() {
  return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function MeasurementProvider({ children }: { children: ReactNode }) {
  const { addNotification } = useNotifications(); // NEW
  const [savedMeasurements, setSavedMeasurements] = useState<Measurement[]>([
    {
      id: 'm1',
      name: 'My Measurements',
      updatedOn: '12 May 2025',
      values: { bust: 36, waist: 30, hip: 38, shoulder: 14, sleeveLength: 18 },
    },
  ]);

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
    const newBooking: Booking = {
      ...b,
      id: `b${Date.now()}`,
      // doorstep visits must be approved by the admin first; video calls need no address check
      status: isVideo ? 'approved' : 'pending',
      createdAt: Date.now(),
    };
    setBookings((prev) => [newBooking, ...prev]);

    if (isVideo) {
      addNotification({
        title: 'Video call booked',
        body: `Your virtual fit check is confirmed for ${b.date}, ${b.timeSlot}.`,
        type: 'system',
        titleKey: 'notifVideoBookedTitle',
        bodyKey: 'notifVideoBookedBody',
        params: { date: b.date, slot: b.timeSlot },
      });
    } else {
      addNotification({
        title: 'Appointment request sent',
        body: `We're checking your address for ${b.date}, ${b.timeSlot}. We'll let you know once it's approved.`,
        type: 'system',
        titleKey: 'notifApptRequestedTitle',
        bodyKey: 'notifApptRequestedBody',
        params: { date: b.date, slot: b.timeSlot },
      });
      // send it to the admin panel (exact address included) — fire-and-forget
      if (ADMIN_API_URL) {
        fetch(`${ADMIN_API_URL}/appointments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newBooking),
        }).catch(() => {});
      }
    }
    return newBooking.id;
  };

  const setBookingStatus = useCallback(
    (id: string, status: BookingStatus, reason?: string) => {
      setBookings((prev) =>
        prev.map((x) =>
          x.id === id && x.status !== status
            ? { ...x, status, rejectionReason: status === 'rejected' ? reason : undefined, reviewedAt: Date.now() }
            : x,
        ),
      );
      const cur = bookingsRef.current.find((x) => x.id === id);
      if (!cur || cur.status === status || status === 'pending') return;
      addNotification(
        status === 'approved'
          ? {
              title: 'Appointment confirmed',
              body: `Your doorstep measurement is confirmed for ${cur.date}, ${cur.timeSlot}.`,
              type: 'system',
              titleKey: 'notifApptApprovedTitle',
              bodyKey: 'notifDoorstepBookedBody',
              params: { date: cur.date, slot: cur.timeSlot },
            }
          : {
              title: 'Appointment not accepted',
              body: `We couldn't accept your appointment for ${cur.date}, ${cur.timeSlot}. Your fee will be refunded.`,
              type: 'system',
              titleKey: 'notifApptRejectedTitle',
              bodyKey: 'notifApptRejectedBody',
              params: { date: cur.date, slot: cur.timeSlot },
            },
      );
    },
    [addNotification],
  );

  // While a doorstep request is waiting, ask the admin panel for the decision.
  const hasPending = bookings.some((x) => x.status === 'pending' && x.mode !== 'video');
  useEffect(() => {
    if (!ADMIN_API_URL || !hasPending) return;
    const tick = async () => {
      for (const x of bookingsRef.current.filter((y) => y.status === 'pending' && y.mode !== 'video')) {
        try {
          const res = await fetch(`${ADMIN_API_URL}/appointments/${x.id}`);
          const json = await res.json();
          if (json?.status === 'approved' || json?.status === 'rejected') setBookingStatus(x.id, json.status, json.reason);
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

  // name/garment are optional so existing calls don't break; name falls back
  // to a sensible default when not provided.
  const saveSelfMeasurement = (values: Record<string, number>, name?: string, garment?: GarmentType) =>
    setSavedMeasurements((prev) => [
      ...prev,
      {
        id: `m${Date.now()}`,
        name: name?.trim() ? name.trim() : `Measurement ${prev.length + 1}`,
        updatedOn: 'Just now',
        values,
        garment,
      },
    ]);

  const updateMeasurement = (id: string, values: Record<string, number>, name?: string, garment?: GarmentType) =>
    setSavedMeasurements((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              values,
              name: name?.trim() ? name.trim() : m.name,
              garment: garment ?? m.garment,
              updatedOn: todayLabel(),
            }
          : m
      )
    );

  const removeMeasurement = (id: string) =>
    setSavedMeasurements((prev) => prev.filter((m) => m.id !== id));

  const getMeasurement = (id: string) => savedMeasurements.find((m) => m.id === id);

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
        removeMeasurement,
        getMeasurement,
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