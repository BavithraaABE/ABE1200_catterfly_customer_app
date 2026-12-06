// LOCATION: src/contexts/PrivacyContext.tsx   (NEW file)
// Privacy Centre state, kept per Customer ID on the phone and (when the Supabase keys are set) sent to the privacy team:
//  * the consent ledger — append-only; "current state" of each purpose is derived from it (lib/privacy.ts)
//  * the customer's privacy requests / grievances, with request ID, date, status, response and audit trail
//  * anything not yet received by the server stays queued (synced: false) and is re-sent on the next refresh — safe to repeat,
//    because every row carries a client-made ID and the server ignores duplicates.
//
// Provider order (AppProviders.tsx): needs Auth, User and Notification above it.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import { useUser } from './UserContext';
import { useNotifications } from './NotificationContext';
import { acceptanceIsCurrent, clearPendingAcceptance, loadPendingAcceptance, makeAcceptance, type AcceptanceRecord } from '../lib/acceptance';
import {
  PrivacyApiError,
  STATUS_LABEL,
  consentState,
  getPurpose,
  makeConsentEvent,
  makeRequest,
  mergeRequest,
  privacyApi,
  referencedStates,
  type ConsentEvent,
  type ConsentPurposeId,
  type ConsentState,
  type DataCategoryId,
  type PrivacyRequest,
  type RequestType,
} from '../lib/privacy';

interface Stored {
  events: ConsentEvent[];
  requests: PrivacyRequest[];
  acceptances: AcceptanceRecord[];
}
const EMPTY: Stored = { events: [], requests: [], acceptances: [] };
const storeKey = (customerId: string) => `catterfly:privacy:${customerId}`;
const REFRESH_MS = 5 * 60 * 1000;

export type ConsentResult = { ok: boolean; message: string; event?: ConsentEvent };
export type RequestResult = { ok: boolean; message: string; request?: PrivacyRequest };

interface PrivacyState {
  ready: boolean;
  customerId: string;
  /** true = sent to the privacy team's system; false = recorded on this phone only (no server configured) */
  connected: boolean;
  events: ConsentEvent[];
  requests: PrivacyRequest[];
  /** newest first */
  history: ConsentEvent[];
  consentFor: (purposeId: ConsentPurposeId, referenceId?: string) => ConsentState;
  /** choices about individual images (e.g. one design-reference photo) for a purpose */
  referencedConsents: (purposeId: ConsentPurposeId) => ConsentState[];
  /** The customer explicitly says yes or no. Never called with a default value. */
  setConsent: (purposeId: ConsentPurposeId, choice: 'granted' | 'declined', opts?: { referenceId?: string; source?: string }) => ConsentResult;
  /** Ends an active consent from now on. Records the withdrawal date/time. */
  withdrawConsent: (purposeId: ConsentPurposeId, opts?: { referenceId?: string; source?: string }) => ConsentResult;
  submitRequest: (args: { type: RequestType; details: string; categories?: DataCategoryId[]; relatedRequestId?: string; acknowledgements?: string[] }) => Promise<RequestResult>;
  getRequest: (id: string) => PrivacyRequest | undefined;
  refresh: () => Promise<void>;
  refreshing: boolean;
  /** Terms / Privacy Policy acceptances, oldest first */
  acceptances: AcceptanceRecord[];
  /** true when the latest acceptance covers the Terms and Privacy Policy versions now in force */
  acceptanceCurrent: boolean;
  /** The customer ticks agree to the versions now in force (used when a policy version changes). */
  acceptCurrentPolicies: () => void;
}

const PrivacyContext = createContext<PrivacyState | undefined>(undefined);

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const { user } = useUser();
  const { addNotification } = useNotifications();

  const customerId = isAuthenticated ? user?.customerId ?? '' : '';
  const [store, setStore] = useState<Stored>(EMPTY);
  const [hydratedFor, setHydratedFor] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const storeRef = useRef(store);
  storeRef.current = store;
  const flushing = useRef(false);

  /* ---- load / save this customer's records ---- */
  useEffect(() => {
    let cancelled = false;
    setHydratedFor(null);
    if (!customerId) {
      setStore(EMPTY);
      return;
    }
    AsyncStorage.getItem(storeKey(customerId))
      .then((raw) => {
        const saved = raw ? (JSON.parse(raw) as Partial<Stored>) : null;
        if (!cancelled) setStore({ events: saved?.events ?? [], requests: saved?.requests ?? [], acceptances: saved?.acceptances ?? [] });
      })
      .catch(() => {
        if (!cancelled) setStore(EMPTY);
      })
      .finally(() => {
        if (!cancelled) setHydratedFor(customerId);
      });
    return () => {
      cancelled = true;
    };
  }, [customerId]);

  useEffect(() => {
    if (!customerId || hydratedFor !== customerId) return; // never overwrite the saved copy before it has been read
    AsyncStorage.setItem(storeKey(customerId), JSON.stringify(store)).catch(() => {});
  }, [store, hydratedFor, customerId]);

  const ready = !!customerId && hydratedFor === customerId;

  /* ---- attach the login-screen acceptance (made before a Customer ID existed) to this customer ---- */
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    loadPendingAcceptance().then((pending) => {
      if (cancelled || !pending) return;
      const rec: AcceptanceRecord = { ...pending, customerId };
      setStore((p) => (p.acceptances.some((a) => a.id === rec.id) ? p : { ...p, acceptances: [...p.acceptances, rec] }));
      clearPendingAcceptance();
    });
    return () => {
      cancelled = true;
    };
  }, [ready, customerId]);

  const acceptCurrentPolicies = useCallback(() => {
    if (!customerId) return;
    const rec = makeAcceptance(customerId);
    setStore((p) => ({ ...p, acceptances: [...p.acceptances, rec] }));
  }, [customerId]);

  /* ---- consent ---- */
  const record = useCallback(
    (purposeId: ConsentPurposeId, choice: 'granted' | 'declined' | 'withdrawn', opts?: { referenceId?: string; source?: string; withdrawsEventId?: string }): ConsentEvent => {
      const event = makeConsentEvent({ customerId, purposeId, choice, referenceId: opts?.referenceId, source: opts?.source, withdrawsEventId: opts?.withdrawsEventId });
      setStore((p) => ({ ...p, events: [...p.events, event] }));
      storeRef.current = { ...storeRef.current, events: [...storeRef.current.events, event] };
      return event;
    },
    [customerId],
  );

  const setConsent = useCallback<PrivacyState['setConsent']>(
    (purposeId, choice, opts) => {
      if (!ready) return { ok: false, message: 'Please log in to manage your privacy choices.' };
      const p = getPurpose(purposeId);
      const event = record(purposeId, choice, opts);
      const text = choice === 'granted' ? `Consent recorded: ${p.title}.` : `Recorded: you said no to ${p.title}.`;
      addNotification({ title: 'Privacy choice saved', body: `${text} You can change this any time in the Privacy Centre.`, type: 'system', link: '/privacy-centre/consents' });
      return { ok: true, message: text, event };
    },
    [ready, record, addNotification],
  );

  const withdrawConsent = useCallback<PrivacyState['withdrawConsent']>(
    (purposeId, opts) => {
      if (!ready) return { ok: false, message: 'Please log in to manage your privacy choices.' };
      const current = consentState(storeRef.current.events, purposeId, opts?.referenceId);
      if (current.status !== 'active' || !current.event) return { ok: false, message: 'There is no active consent to withdraw.' };
      const p = getPurpose(purposeId);
      const event = record(purposeId, 'withdrawn', { ...opts, withdrawsEventId: current.event.id });
      addNotification({ title: 'Consent withdrawn', body: `You withdrew your consent for ${p.title}. Your orders and account are not affected.`, type: 'system', link: '/privacy-centre/consents' });
      return { ok: true, message: `Consent withdrawn: ${p.title}.`, event };
    },
    [ready, record, addNotification],
  );

  /* ---- requests ---- */
  const submitRequest = useCallback<PrivacyState['submitRequest']>(
    async (args) => {
      if (!ready) return { ok: false, message: 'Please log in first.' };
      const req = makeRequest({ customerId, ...args });
      let saved = req;
      let message = 'Your request has been recorded on this phone. It will be sent to the privacy team as soon as this app is connected.';
      if (privacyApi.live) {
        try {
          saved = mergeRequest(req, await privacyApi.submitRequest(req));
          message = 'Your request has been sent to the privacy team.';
        } catch (e) {
          const err = e as { definitive?: boolean; message?: string };
          if (e instanceof PrivacyApiError && err.definitive) return { ok: false, message: err.message ?? 'Your request could not be sent.' };
          message = 'You are offline or the server is busy. Your request is saved and will be sent automatically.';
        }
      }
      setStore((p) => ({ ...p, requests: [saved, ...p.requests] }));
      storeRef.current = { ...storeRef.current, requests: [saved, ...storeRef.current.requests] };
      addNotification({ title: 'Privacy request received', body: `Request ${saved.id} has been recorded. Track it in the Privacy Centre.`, type: 'system', link: `/privacy-centre/requests/${saved.id}` });
      return { ok: true, message, request: saved };
    },
    [ready, customerId, addNotification],
  );

  /* ---- send what the server has not received yet, then pull the privacy team's updates ---- */
  const refresh = useCallback(async () => {
    if (!privacyApi.live || !customerId || hydratedFor !== customerId || flushing.current) return;
    flushing.current = true;
    setRefreshing(true);
    try {
      // 1. consent rows, oldest first (so withdrawals always arrive after their grant)
      for (const e of storeRef.current.events.filter((x) => !x.synced).sort((a, b) => a.at.localeCompare(b.at))) {
        await privacyApi.recordConsent(e);
        setStore((p) => ({ ...p, events: p.events.map((x) => (x.id === e.id ? { ...x, synced: true } : x)) }));
      }
      // 2. requests the server has not got
      for (const r of storeRef.current.requests.filter((x) => !x.synced)) {
        const remote = await privacyApi.submitRequest(r);
        setStore((p) => ({ ...p, requests: p.requests.map((x) => (x.id === r.id ? mergeRequest(x, remote) : x)) }));
      }
      // 3. status changes made by the privacy team
      const remote: PrivacyRequest[] = await privacyApi.myRequests(customerId);
      const before = storeRef.current.requests;
      remote.forEach((r: PrivacyRequest) => {
        const old = before.find((x) => x.id === r.id);
        if (old && old.status !== r.status) {
          addNotification({ title: 'Privacy request update', body: `Request ${r.id} is now: ${STATUS_LABEL[r.status]}.`, type: 'system', link: `/privacy-centre/requests/${r.id}` });
        }
      });
      setStore((p) => {
        const merged = p.requests.map((x) => {
          const r = remote.find((y: PrivacyRequest) => y.id === x.id);
          return r ? mergeRequest(x, r) : x;
        });
        // requests made on another device
        const extra = remote.filter((r: PrivacyRequest) => !p.requests.some((x) => x.id === r.id)).map((r: PrivacyRequest) => ({ ...r, synced: true }));
        return { ...p, requests: [...extra, ...merged].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)) };
      });
    } catch (e) {
      console.warn('[privacy] could not sync — will try again', e);
    } finally {
      flushing.current = false;
      setRefreshing(false);
    }
  }, [customerId, hydratedFor, addNotification]);

  useEffect(() => {
    if (!ready) return;
    void refresh();
    const timer = setInterval(() => void refresh(), REFRESH_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refresh();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [ready, refresh]);

  const events = store.events;
  const value = useMemo<PrivacyState>(
    () => ({
      ready,
      customerId,
      connected: privacyApi.live,
      events,
      requests: store.requests,
      history: [...events].sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id)),
      consentFor: (purposeId, referenceId) => consentState(events, purposeId, referenceId),
      referencedConsents: (purposeId) => referencedStates(events, purposeId),
      setConsent,
      withdrawConsent,
      submitRequest,
      getRequest: (id) => store.requests.find((r) => r.id === id),
      refresh,
      refreshing,
      acceptances: store.acceptances,
      acceptanceCurrent: acceptanceIsCurrent(store.acceptances),
      acceptCurrentPolicies,
    }),
    [ready, customerId, events, store.requests, store.acceptances, setConsent, withdrawConsent, submitRequest, refresh, refreshing, acceptCurrentPolicies],
  );

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}

export function usePrivacy() {
  const ctx = useContext(PrivacyContext);
  if (!ctx) throw new Error('usePrivacy must be used within PrivacyProvider');
  return ctx;
}