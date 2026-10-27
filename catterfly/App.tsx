// LOCATION: App.tsx   (project root, same level as package.json. REPLACE the existing file)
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
import { C } from './src/theme';

import Splash from './src/pages/Splash';
import Login from './src/pages/Login';
import OtpVerifyScreen from './src/pages/OtpVerifyScreen';
import Home from './src/pages/Home';
import Designs from './src/pages/Designs';
import DesignDetail from './src/pages/DesignDetail';
import AIRecommend from './src/pages/AIRecommend';
import DesignUpload from './src/pages/DesignUpload';
import Serviceability from './src/pages/Serviceability';
import MeasurementChoice from './src/pages/MeasurementChoice';
import BookMeasurement from './src/pages/BookMeasurement';
import RepFeedback from './src/pages/RepFeedback'; // NEW (rep feedback)
import SelfMeasurement from './src/pages/SelfMeasurement';
import UploadMeasurement from './src/pages/UploadMeasurement'; // NEW (type in known measurements)
import VideoCallMeasurement from './src/pages/VideoCallMeasurement';
import SavedMeasurements from './src/pages/SavedMeasurements';
import MeasurementDetail from './src/pages/MeasurementDetail';
import AppointmentConfirmed from './src/pages/AppointmentConfirmed'; // NEW (after booking a representative)
import OrderReview from './src/pages/OrderReview';
import Checkout from './src/pages/Checkout';
import OrderTracking from './src/pages/OrderTracking';
import OrderSummaryPage from './src/pages/OrderSummaryPage'; // NEW (cart -> long-press -> view order summary)
import PaymentSuccess from './src/pages/PaymentSuccess'; // NEW (payment successful / order confirmed)
import QuickPay from './src/pages/QuickPay'; // NEW (Quick-Pay)
import Orders from './src/pages/Orders';
import Cart from './src/pages/Cart';
import Wishlist from './src/pages/Wishlist';
import Notifications from './src/pages/Notifications';
import Offers from './src/pages/Offers';
import Referral from './src/pages/Referral';
import Subscription from './src/pages/Subscription';
import Profile from './src/pages/Profile';
import SettingsPage from './src/pages/Settings';
import ChangePassword from './src/pages/ChangePassword';
import PrivacySettings from './src/pages/PrivacySettings';
import Addresses from './src/pages/Addresses';
import DeliveryConfirmation from './src/pages/DeliveryConfirmation';
import About from './src/pages/About';
import HelpSupport from './src/pages/HelpSupport'; // NEW (Help & Support)
import CustomKurtiFlow from './src/pages/customize/CustomKurtiFlow';
import CustomBlouseFlow from './src/pages/customize/CustomBlouseFlow';

SplashScreen.preventAutoHideAsync().catch(() => {});

const routes: AppRoute[] = [
  { path: '/', component: Splash, animation: 'fade', gestureEnabled: false },
  { path: '/login', component: Login, gestureEnabled: false },
  { path: '/otp-verify', component: OtpVerifyScreen },
  { path: '/home', component: Home, animation: 'fade', gestureEnabled: false },
  { path: '/designs', component: Designs, animation: 'fade' }, // bottom-nav tab: fade
  { path: '/designs/:id', component: DesignDetail },
  { path: '/ai-recommend', component: AIRecommend },
  { path: '/design-upload', component: DesignUpload },
  { path: '/customize/kurti', component: CustomKurtiFlow },
  { path: '/customize/blouse', component: CustomBlouseFlow },
  { path: '/serviceability', component: Serviceability },
  { path: '/measurement-choice', component: MeasurementChoice },
  { path: '/measurements', component: SavedMeasurements },
  { path: '/measurements/:id', component: MeasurementDetail },
  { path: '/book-measurement', component: BookMeasurement },
  { path: '/appointment-confirmed', component: AppointmentConfirmed, animation: 'fade_from_bottom', gestureEnabled: false }, // NEW
  { path: '/rep-feedback/:id', component: RepFeedback }, // NEW (rep feedback)
  { path: '/self-measurement', component: SelfMeasurement },
  { path: '/upload-measurement', component: UploadMeasurement }, // NEW
  { path: '/video-call-measurement', component: VideoCallMeasurement },
  { path: '/saved-measurements', component: SavedMeasurements },
  { path: '/order-review', component: OrderReview },
  { path: '/checkout', component: Checkout },
  { path: '/order-tracking/:id', component: OrderTracking },
  { path: '/order-summary/:id', component: OrderSummaryPage }, // NEW
  { path: '/payment-success/:id', component: PaymentSuccess, animation: 'fade_from_bottom', gestureEnabled: false }, // NEW
  { path: '/pay/:id', component: QuickPay }, // NEW (Quick-Pay)
  { path: '/orders', component: Orders, animation: 'fade', gestureEnabled: false },
  { path: '/cart', component: Cart, animation: 'fade', gestureEnabled: false },
  { path: '/wishlist', component: Wishlist, animation: 'fade', gestureEnabled: false },
  { path: '/notifications', component: Notifications },
  { path: '/offers', component: Offers },
  { path: '/referral', component: Referral },
  { path: '/subscription', component: Subscription },
  { path: '/profile', component: Profile, animation: 'fade', gestureEnabled: false },
  { path: '/settings', component: SettingsPage },
  { path: '/change-password', component: ChangePassword },
  { path: '/privacy-settings', component: PrivacySettings },
  { path: '/addresses', component: Addresses },
  { path: '/delivery-confirmation/:id', component: DeliveryConfirmation },
  { path: '/about', component: About },
  { path: '/help-support', component: HelpSupport }, // NEW (Help & Support)
];

/**
 * If the saved session expires while the app is open (e.g. it was backgrounded for weeks),
 * send the customer back to Login. Otherwise they stay logged in — no OTP on every open.
 */
function SessionGuard() {
  const { isAuthenticated, sessionExpired } = useAuth();
  const wasAuthenticated = useRef(false);
  useEffect(() => {
    if (wasAuthenticated.current && !isAuthenticated && sessionExpired) resetTo('/login');
    wasAuthenticated.current = isAuthenticated;
  }, [isAuthenticated, sessionExpired]);
  return null;
}

/**
 * Opens shared Catterfly design links (…/design/<id>). Waits until the customer is logged in and past
 * the splash/login screens, then pushes the design on top of whatever they were doing.
 */
const NOT_READY_ROUTES = ['/', '/login', '/otp-verify'];
function DeepLinkHandler() {
  const { isAuthenticated } = useAuth();
  const pendingId = useRef<string | null>(null);
  const [hasPending, setHasPending] = useState(false);

  useEffect(() => {
    const capture = (url: string | null) => {
      const id = url ? parseDesignLink(url) : null;
      if (id) {
        pendingId.current = id;
        setHasPending(true);
      }
    };
    Linking.getInitialURL().then(capture).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => capture(url));
    return () => sub.remove();
  }, []);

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
  const [poppinsLoaded] = usePoppins({ Poppins_300Light, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
  const [playfairLoaded] = usePlayfair({ PlayfairDisplay_500Medium, PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold, PlayfairDisplay_800ExtraBold });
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
    <View style={{ flex: 1, backgroundColor: C.royal }} onLayout={onLayoutRootView}>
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