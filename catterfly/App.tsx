// LOCATION: App.tsx   (project root, next to src/ — REPLACE the existing file)
// CHANGE (NEW): /faqs route (FAQ screen — short answers with links to the controlling policy).
// CHANGE (NEW): Privacy Centre routes — /privacy-centre, /privacy-centre/consents, /data-request, /delete-account, /requests, /requests/:id, /grievance, /history, /contact.
// CHANGE (fix): registered the missing routes /rewards-coupons, /legal-policies and /legal/:slug. Profile > "Rewards and Coupons" / "Legal and Policies" and
//         Settings > policies navigated to them but they were never registered, so tapping did nothing.
// CHANGE: Shop & Stitch flows (/customize/chudi, /kurti, /blouse) are wrapped in withTailoringGate -> tailoring availability is shown
//         before the customer can proceed; when full/paused they are offered "Buy material without stitching".
// EARLIER: (Design Studio screens removed — design pick / upload-your-own now lives inside each Chudi customisation step.)
// EARLIER: NEW route /materials/:id (Material Details — BUY MATERIAL / CUSTOMISE & STITCH).
// EARLIER: NEW route /alteration/:id (free alteration request for a delivered order — uses the Essentials / Signature allowance).
// EARLIER: route /my-membership (CATTERFLY Essentials / Signature).
// EARLIER: Payments section routes (/payments, /payments/cards, /payments/upi, /payments/wallets, /payments/credits,
//         /payments/history, /payments/history/:id, /payments/refunds).
//          invite links (…/invite/CODE · catterfly://invite/CODE) are captured by DeepLinkHandler and handed to the Referral
//         context, which links the code to the referrer once the customer is logged in. Earlier: /membership route, /customize/chudi.
import 'react-native-gesture-handler';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import * as Linking from 'expo-linking';
import { StackActions } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts as usePoppins, Poppins_300Light, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { useFonts as usePlayfair, PlayfairDisplay_500Medium, PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold, PlayfairDisplay_800ExtraBold } from '@expo-google-fonts/playfair-display';
import { useFonts as useTangerine, Tangerine_700Bold } from '@expo-google-fonts/tangerine';

import { AppProviders } from './src/contexts/AppProviders';
import { useAuth } from './src/contexts/AuthContext';
import { AppNavigator, navigationRef, resetTo, type AppRoute } from './src/nav/router';
import { parseDesignLink } from './src/lib/shareDesign';
import { parseReferralLink } from './src/lib/referral';
import { useReferral } from './src/contexts/ReferralContext';
import { C } from './src/theme';
import { withTailoringGate } from './src/components/TailoringAvailability'; // NEW: tailoring availability gate for Shop & Stitch

import Splash from './src/pages/Splash';
import Login from './src/pages/Login';
import OtpVerifyScreen from './src/pages/OtpVerifyScreen';
import Home from './src/pages/Home';
import Materials from './src/pages/Materials'; // NEW: Shop Materials
import MaterialDetail from './src/pages/MaterialDetail'; // NEW: Material Details page
import Designs from './src/pages/Designs';
import DesignDetail from './src/pages/DesignDetail';
import AIRecommend from './src/pages/AIRecommend';
import DesignUpload from './src/pages/DesignUpload';
import Serviceability from './src/pages/Serviceability';
import MeasurementChoice from './src/pages/MeasurementChoice';
import BookMeasurement from './src/pages/BookMeasurement';
import RepFeedback from './src/pages/RepFeedback';
import SelfMeasurement from './src/pages/SelfMeasurement';
import UploadMeasurement from './src/pages/UploadMeasurement';
import VideoCallMeasurement from './src/pages/VideoCallMeasurement';
import SavedMeasurements from './src/pages/SavedMeasurements';
import MeasurementDetail from './src/pages/MeasurementDetail';
import BodyShapeSuggestion from './src/pages/BodyShapeSuggestion';
import AppointmentConfirmed from './src/pages/AppointmentConfirmed';
import OrderReview from './src/pages/OrderReview';
import Checkout from './src/pages/Checkout';
import OrderTracking from './src/pages/OrderTracking';
import OrderSummaryPage from './src/pages/OrderSummaryPage';
import PaymentSuccess from './src/pages/PaymentSuccess';
import QuickPay from './src/pages/QuickPay';
import Orders from './src/pages/Orders';
import Cart from './src/pages/Cart';
import Wishlist from './src/pages/Wishlist';
import Notifications from './src/pages/Notifications';
import Offers from './src/pages/Offers';
import Referral from './src/pages/Referral';
import Subscription from './src/pages/Subscription';
import Membership from './src/pages/Membership'; // CATTERFLY Membership (Butterfly Journey)
import CatterflyMembership from './src/pages/CatterflyMembership'; // NEW: My Membership — Essentials / Signature
import AlterationRequest from './src/pages/AlterationRequest'; // NEW: free alteration request
import Profile from './src/pages/Profile';
import MyAccount from './src/pages/MyAccount'; // NEW: Manage Account
import CustomerPreferences from './src/pages/CustomerPreferences';
import SettingsPage from './src/pages/Settings';
import ChangePassword from './src/pages/ChangePassword';
import PrivacySettings from './src/pages/PrivacySettings';
import Addresses from './src/pages/Addresses';
import DeliveryConfirmation from './src/pages/DeliveryConfirmation';
import About from './src/pages/About';
import HelpSupport from './src/pages/HelpSupport';
import RewardsCoupons from './src/pages/RewardsCoupons'; // FIX: Rewards and Coupons
import LegalPolicies from './src/pages/LegalPolicies'; // FIX: Legal and Policies list
import LegalPolicy from './src/pages/LegalPolicy'; // FIX: single policy page
import Faqs from './src/pages/Faqs'; // NEW: FAQs
import CustomKurtiFlow from './src/pages/customize/CustomKurtiFlow';
import CustomBlouseFlow from './src/pages/customize/CustomBlouseFlow';
import CustomChudiFlow from './src/pages/customize/CustomChudiFlow'; // NEW: Chudi Made-to-Measure flow
import Payments from './src/pages/Payments'; // NEW: Payments & Currencies hub
import SavedCards from './src/pages/payments/SavedCards';
import SavedUpi from './src/pages/payments/SavedUpi';
import Wallets from './src/pages/payments/Wallets';
import Credits from './src/pages/payments/Credits';
import PaymentHistory from './src/pages/payments/PaymentHistory';
import TransactionDetail from './src/pages/payments/TransactionDetail';
import RefundDetails from './src/pages/payments/RefundDetails';
import PrivacyCentre from './src/pages/privacy/PrivacyCentre'; // NEW: Privacy Centre
import ConsentDashboard from './src/pages/privacy/ConsentDashboard';
import DataRequest from './src/pages/privacy/DataRequest';
import DeleteAccount from './src/pages/privacy/DeleteAccount';
import { RequestList, RequestDetail } from './src/pages/privacy/Requests';
import Grievance from './src/pages/privacy/Grievance';
import PolicyHistory from './src/pages/privacy/PolicyHistory';
import PrivacyContact from './src/pages/privacy/PrivacyContact';

// NEW: created once (stable component identity) — each shows tailoring availability first
const GatedKurtiFlow = withTailoringGate(CustomKurtiFlow, 'kurti');
const GatedBlouseFlow = withTailoringGate(CustomBlouseFlow, 'blouse');
const GatedChudiFlow = withTailoringGate(CustomChudiFlow, 'chudi');

SplashScreen.preventAutoHideAsync().catch(() => {});

const routes: AppRoute[] = [
  { path: '/', component: Splash, animation: 'fade', gestureEnabled: false },
  { path: '/login', component: Login, gestureEnabled: false },
  { path: '/otp-verify', component: OtpVerifyScreen },
  { path: '/home', component: Home, animation: 'fade', gestureEnabled: false },

  // NEW: Independent Shop Materials journey
  { path: '/materials', component: Materials, animation: 'fade' },
  { path: '/materials/:id', component: MaterialDetail }, // NEW

  { path: '/designs', component: Designs, animation: 'fade' },
  { path: '/designs/:id', component: DesignDetail },
  { path: '/ai-recommend', component: AIRecommend },
  { path: '/design-upload', component: DesignUpload },
  { path: '/customize/kurti', component: GatedKurtiFlow },
  { path: '/customize/blouse', component: GatedBlouseFlow },
  { path: '/customize/chudi', component: GatedChudiFlow },
  { path: '/serviceability', component: Serviceability },
  { path: '/measurement-choice', component: MeasurementChoice },
  { path: '/measurements', component: SavedMeasurements },
  { path: '/measurements/:id', component: MeasurementDetail },
  { path: '/body-shape-suggestion', component: BodyShapeSuggestion },
  { path: '/book-measurement', component: BookMeasurement },
  { path: '/appointment-confirmed', component: AppointmentConfirmed, animation: 'fade_from_bottom', gestureEnabled: false },
  { path: '/rep-feedback/:id', component: RepFeedback },
  { path: '/self-measurement', component: SelfMeasurement },
  { path: '/upload-measurement', component: UploadMeasurement },
  { path: '/video-call-measurement', component: VideoCallMeasurement },
  { path: '/saved-measurements', component: SavedMeasurements },
  { path: '/order-review', component: OrderReview },
  { path: '/checkout', component: Checkout },
  { path: '/order-tracking/:id', component: OrderTracking },
  { path: '/order-summary/:id', component: OrderSummaryPage },
  { path: '/payment-success/:id', component: PaymentSuccess, animation: 'fade_from_bottom', gestureEnabled: false },
  { path: '/pay/:id', component: QuickPay },
  { path: '/orders', component: Orders, animation: 'fade', gestureEnabled: false },
  { path: '/cart', component: Cart, animation: 'fade', gestureEnabled: false },
  { path: '/wishlist', component: Wishlist, animation: 'fade', gestureEnabled: false },
  { path: '/notifications', component: Notifications },
  { path: '/offers', component: Offers },
  { path: '/referral', component: Referral },
  { path: '/subscription', component: Subscription },
  { path: '/membership', component: Membership },
  { path: '/my-membership', component: CatterflyMembership }, // NEW
  { path: '/alteration/:id', component: AlterationRequest }, // NEW

  // NEW: Payments & Currencies
  { path: '/payments', component: Payments },
  { path: '/payments/cards', component: SavedCards },
  { path: '/payments/upi', component: SavedUpi },
  { path: '/payments/wallets', component: Wallets },
  { path: '/payments/credits', component: Credits },
  { path: '/payments/history', component: PaymentHistory },
  { path: '/payments/history/:id', component: TransactionDetail },
  { path: '/payments/refunds', component: RefundDetails },

  { path: '/profile', component: Profile, animation: 'fade', gestureEnabled: false },
  { path: '/my-account', component: MyAccount },
  { path: '/customer-preferences', component: CustomerPreferences },
  { path: '/settings', component: SettingsPage },
  { path: '/change-password', component: ChangePassword },
  { path: '/privacy-settings', component: PrivacySettings },
  // NEW: Privacy Centre
  { path: '/privacy-centre', component: PrivacyCentre },
  { path: '/privacy-centre/consents', component: ConsentDashboard },
  { path: '/privacy-centre/data-request', component: DataRequest },
  { path: '/privacy-centre/delete-account', component: DeleteAccount },
  { path: '/privacy-centre/requests', component: RequestList },
  { path: '/privacy-centre/requests/:id', component: RequestDetail },
  { path: '/privacy-centre/grievance', component: Grievance },
  { path: '/privacy-centre/history', component: PolicyHistory },
  { path: '/privacy-centre/contact', component: PrivacyContact },
  { path: '/addresses', component: Addresses },
  { path: '/delivery-confirmation/:id', component: DeliveryConfirmation },
  { path: '/about', component: About },
  { path: '/help-support', component: HelpSupport },
  { path: '/rewards-coupons', component: RewardsCoupons }, // FIX
  { path: '/legal-policies', component: LegalPolicies }, // FIX
  { path: '/legal/:slug', component: LegalPolicy }, // FIX
  { path: '/faqs', component: Faqs }, // NEW
];

function SessionGuard() {
  const { isAuthenticated, sessionExpired } = useAuth();
  const wasAuthenticated = useRef(false);

  useEffect(() => {
    if (wasAuthenticated.current && !isAuthenticated && sessionExpired) {
      resetTo('/login');
    }
    wasAuthenticated.current = isAuthenticated;
  }, [isAuthenticated, sessionExpired]);

  return null;
}

const NOT_READY_ROUTES = ['/', '/login', '/otp-verify'];

function DeepLinkHandler() {
  const { isAuthenticated } = useAuth();
  const { setPendingCode } = useReferral();
  const pendingId = useRef<string | null>(null);
  const [hasPending, setHasPending] = useState(false);

  useEffect(() => {
    const capture = (url: string | null) => {
      // invitation link -> remember the referral code (works before login; linked to the referrer after login)
      const ref = url ? parseReferralLink(url) : null;
      if (ref) setPendingCode(ref.code);

      const id = url ? parseDesignLink(url) : null;
      if (id) {
        pendingId.current = id;
        setHasPending(true);
      }
    };

    Linking.getInitialURL().then(capture).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => capture(url));

    return () => sub.remove();
  }, [setPendingCode]);

  useEffect(() => {
    if (!hasPending || !isAuthenticated) return;

    const timer = setInterval(() => {
      const id = pendingId.current;
      if (!id || !navigationRef.isReady()) return;

      const current = navigationRef.getCurrentRoute()?.name ?? '/';
      if (NOT_READY_ROUTES.includes(current)) return;

      pendingId.current = null;
      setHasPending(false);
      navigationRef.dispatch(StackActions.push('/designs/:id', { id }));
    }, 400);

    return () => clearInterval(timer);
  }, [hasPending, isAuthenticated]);

  return null;
}

export default function App() {
  const [poppinsLoaded] = usePoppins({
    Poppins_300Light,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const [playfairLoaded] = usePlayfair({
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    PlayfairDisplay_800ExtraBold,
  });

  const [tangerineLoaded] = useTangerine({ Tangerine_700Bold });

  const fontsLoaded = poppinsLoaded && playfairLoaded && tangerineLoaded;
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    if (fontsLoaded) setAppReady(true);
  }, [fontsLoaded]);

  const onLayoutRootView = useCallback(() => {
    if (appReady) SplashScreen.hideAsync().catch(() => {});
  }, [appReady]);

  if (!appReady) return null;

  return (
    <View
      style={{ flex: 1, backgroundColor: C.royal }}
      onLayout={onLayoutRootView}
    >
      <SafeAreaProvider>
        <AppProviders>
          <SessionGuard />
          <DeepLinkHandler />
          <AppNavigator routes={routes} initial="/" />
        </AppProviders>
      </SafeAreaProvider>
    </View>
  );
}