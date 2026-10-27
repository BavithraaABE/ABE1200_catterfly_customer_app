// LOCATION: src/contexts/AppProviders.tsx   (REPLACE the existing file)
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
import { OffersProvider } from './OffersContext';
import { ReferralProvider } from './ReferralContext';
import { SubscriptionProvider } from './SubscriptionContext';
import { NotificationProvider } from './NotificationContext';
import { DeliveryProvider } from './DeliveryContext';
import { MaterialProvider } from './MaterialContext';

const providers = [
  AuthProvider,
  LanguageProvider,
  UserProvider,
  MaterialProvider, // live Admin material catalogue + inventory
  NotificationProvider, // MOVED UP: Measurement & Order contexts now send notifications
  CatalogueProvider,
  AIRecommendationProvider,
  UploadProvider,
  ServiceabilityProvider,
  MeasurementProvider,
  CartProvider,
  WishlistProvider,
  OrderProvider,
  PaymentProvider,
  OffersProvider,
  ReferralProvider,
  SubscriptionProvider,
  DeliveryProvider,
];

export function AppProviders({ children }: { children: ReactNode }) {
  return providers.reduceRight((acc, Provider) => <Provider>{acc}</Provider>, children);
}