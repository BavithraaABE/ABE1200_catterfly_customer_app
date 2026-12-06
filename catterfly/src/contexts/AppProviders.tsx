// LOCATION: src/contexts/AppProviders.tsx   (REPLACE the existing file)
// CHANGE: NEW PrivacyProvider (Privacy Centre: consent ledger + privacy requests) sits right after ReferralProvider. Nothing else changed.
// CHANGE (criterion 20 · Admin pricing): NEW AdminConfigProvider (live Admin charges) sits right after TailoringCapacityProvider. Nothing else changed.
// CHANGE: NEW TailoringCapacityProvider (live Admin tailoring capacity + delivery timelines, separate from material stock).
// EARLIER: NEW DesignStudioProvider (after CartProvider).
// EARLIER: MembershipPlanProvider (CATTERFLY Essentials / Signature) MOVED UP to sit right after NotificationProvider and ABOVE OrderProvider,
//         because OrderContext now stamps Signature benefits on each order (needs Auth, User and Notification above it).
// EARLIER: PaymentsHubProvider (Payments & Currencies section) sits right after PaymentProvider — it needs Auth + Order.
//          RewardsProvider now sits BEFORE ReferralProvider (Refer & Earn converts referral points using the Membership rules,
//         so ReferralProvider must be inside RewardsProvider). Nothing else changed.
import type { ReactNode } from 'react';
import { AuthProvider } from './AuthContext';
import { LanguageProvider } from './LanguageContext';
import { UserProvider } from './UserContext';
import { CatalogueProvider } from './CatalogueContext';
import { AIRecommendationProvider } from './AIRecommendationContext';
import { UploadProvider } from './UploadContext';
import { ServiceabilityProvider } from './ServiceabilityContext';
import { MeasurementProvider } from './MeasurementContext';
import { CartProvider } from './CartContext';
import { WishlistProvider } from './WishlistContext';
import { OrderProvider } from './OrderContext';
import { PaymentProvider } from './PaymentContext';
import { PaymentsHubProvider } from './PaymentsHubContext'; // NEW: saved methods, credits, history, refunds + currency config
import { OffersProvider } from './OffersContext';
import { RewardsProvider } from './RewardsContext'; // membership rules + reward-point redemptions (MOVED UP: used by Referral)
import { ReferralProvider } from './ReferralContext'; // Invite Friends / Refer & Earn
import { PrivacyProvider } from './PrivacyContext'; // NEW: Privacy Centre (consents, data requests, grievances)
import { SubscriptionProvider } from './SubscriptionContext';
import { MembershipPlanProvider } from './MembershipPlanContext'; // NEW: CATTERFLY Essentials / Signature
import { NotificationProvider } from './NotificationContext';
import { DeliveryProvider } from './DeliveryContext';
import { MaterialProvider } from './MaterialContext';
import { TailoringCapacityProvider } from './TailoringCapacityContext'; // NEW: Admin-managed tailoring capacity / delivery timeline
import { DesignStudioProvider } from './DesignStudioContext'; // NEW: Design Studio (neck / sleeve / top / bottom) choices
import { AdminConfigProvider } from './AdminConfigContext'; // NEW: Admin-managed pricing (lib/adminConfig.ts)

const providers = [
  AuthProvider,
  LanguageProvider,
  UserProvider,
  MaterialProvider, // live Admin material catalogue + inventory
  TailoringCapacityProvider, // NEW: live Admin tailoring capacity (independent of material stock)
  AdminConfigProvider, // NEW: live Admin pricing (stitching / delivery / rep visit / GST)
  NotificationProvider, // MOVED UP: Measurement, Order & Referral contexts now send notifications
  MembershipPlanProvider, // MOVED UP: needs Auth, User and Notification; OrderProvider (below) reads it
  CatalogueProvider,
  AIRecommendationProvider,
  UploadProvider,
  ServiceabilityProvider,
  MeasurementProvider,
  CartProvider,
  DesignStudioProvider, // NEW: Design Studio choices for the order in progress (read by Order Review + Checkout)
  WishlistProvider,
  OrderProvider,
  PaymentProvider,
  PaymentsHubProvider, // NEW: must sit inside AuthProvider and OrderProvider
  OffersProvider,
  RewardsProvider, // must sit inside AuthProvider; used by lib/membership.ts (useMembership) and ReferralProvider
  ReferralProvider, // needs Auth, User, Order, Notification and Rewards
  PrivacyProvider, // NEW: needs Auth, User and Notification
  SubscriptionProvider,
  DeliveryProvider,
];

export function AppProviders({ children }: { children: ReactNode }) {
  return providers.reduceRight((acc, Provider) => <Provider>{acc}</Provider>, children);
}