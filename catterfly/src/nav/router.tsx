/**
 * Tiny react-router-compatible layer on top of React Navigation's native stack.
 *
 * The web app navigated with path strings (`navigate('/designs/d1')`, `navigate(-1)`,
 * `useParams()`, `useLocation().state`, `useSearchParams()`). Keeping the same API means every
 * screen ports across with almost no logic changes, while the actual navigation is a real
 * native stack (native transitions, swipe-back gesture on iOS, hardware back on Android).
 */
// LOCATION: src/nav/router.tsx   (REPLACE the existing file)
import React, { useCallback, useMemo, type ComponentType } from 'react';
import {
  CommonActions,
  createNavigationContainerRef,
  DefaultTheme,
  NavigationContainer,
  StackActions,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { C } from '../theme';

export interface AppRoute {
  path: string; // e.g. '/designs/:id'
  component: ComponentType;
  animation?: 'slide_from_right' | 'fade' | 'fade_from_bottom' | 'slide_from_bottom' | 'none';
  gestureEnabled?: boolean;
}

let REGISTERED: string[] = [];

function toRegex(pattern: string) {
  const keys: string[] = [];
  const src = pattern.replace(/:([A-Za-z0-9_]+)/g, (_m, k) => {
    keys.push(k);
    return '([^/]+)';
  });
  return { regex: new RegExp(`^${src}$`), keys };
}

export function matchRoute(to: string): { name: string; params: Record<string, string> } | null {
  const [pathPart, queryPart] = to.split('?');
  const path = pathPart.length > 1 ? pathPart.replace(/\/$/, '') : pathPart;
  for (const pattern of REGISTERED) {
    const { regex, keys } = toRegex(pattern);
    const m = regex.exec(path);
    if (m) {
      const params: Record<string, string> = {};
      keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
      if (queryPart) {
        queryPart.split('&').forEach((kv) => {
          const [k, v = ''] = kv.split('=');
          if (k) params[decodeURIComponent(k)] = decodeURIComponent(v);
        });
      }
      return { name: pattern, params };
    }
  }
  return null;
}

export interface NavigateOptions {
  /** replace the current screen instead of pushing */
  replace?: boolean;
  /** wipe the history so `to` becomes the only screen (used after login / logout) */
  reset?: boolean;
  /** arbitrary payload, read back with useLocation().state */
  state?: unknown;
}

export function useNavigate() {
  const nav = useNavigation<any>();
  return useCallback(
    (to: string | number, opts: NavigateOptions = {}) => {
      if (typeof to === 'number') {
        if (to < 0) {
          if (nav.canGoBack()) nav.goBack();
          else nav.dispatch(CommonActions.reset({ index: 0, routes: [{ name: '/home' }] }));
        }
        return;
      }
      const m = matchRoute(to);
      if (!m) {
        console.warn('[router] no route for', to);
        return;
      }
      const params = { ...m.params, ...(opts.state !== undefined ? { __state: opts.state } : {}) };
      if (opts.reset) nav.dispatch(CommonActions.reset({ index: 0, routes: [{ name: m.name, params }] }));
      else if (opts.replace) nav.dispatch(StackActions.replace(m.name, params));
      else nav.dispatch(StackActions.push(m.name, params));
    },
    [nav],
  );
}

export function useParams<T extends Record<string, string | undefined> = Record<string, string | undefined>>(): Partial<T> {
  const route = useRoute<any>();
  return useMemo(() => {
    const { __state, ...rest } = (route.params ?? {}) as Record<string, any>;
    void __state;
    return rest as Partial<T>;
  }, [route.params]);
}

export function useLocation() {
  const route = useRoute<any>();
  return { pathname: route.name as string, state: (route.params as any)?.__state as unknown };
}

export function useSearchParams(): [{ get: (k: string) => string | null }] {
  const params = useParams<Record<string, string>>();
  return [{ get: (k: string) => (params[k] as string | undefined) ?? null }];
}

/** Currently focused route path, for highlighting the bottom nav. */
export function useCurrentPath() {
  return useRoute().name;
}

/** Bottom-nav style jump: make `to` the root of the stack. */
export function useSwitchTab() {
  const nav = useNavigation<any>();
  return useCallback((to: string) => nav.dispatch(CommonActions.reset({ index: 0, routes: [{ name: to }] })), [nav]);
}

const Stack = createNativeStackNavigator();

/** Lets code outside a screen (e.g. the session-expiry guard in App.tsx) navigate. */
export const navigationRef = createNavigationContainerRef<any>();

/** Wipe the stack and go to `to` from anywhere (only works once the navigator is mounted). */
export function resetTo(to: string) {
  if (navigationRef.isReady()) navigationRef.dispatch(CommonActions.reset({ index: 0, routes: [{ name: to }] }));
}

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: C.ivory, card: C.ivory, primary: C.gold, text: C.royalDark, border: 'transparent' },
};

export function AppNavigator({ routes, initial }: { routes: AppRoute[]; initial: string }) {
  REGISTERED = routes.map((r) => r.path);
  return (
    <NavigationContainer theme={theme} ref={navigationRef}>
      <Stack.Navigator
        initialRouteName={initial}
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          // smooth, consistent motion: replacing a screen (e.g. booking -> confirmation) slides forward
          // instead of the default backwards "pop", and the same duration is used everywhere
          animationTypeForReplace: 'push',
          animationDuration: 280,
          contentStyle: { backgroundColor: C.ivory },
        }}
      >
        {routes.map((r) => (
          <Stack.Screen
            key={r.path}
            name={r.path}
            component={r.component}
            options={{
              animation: r.animation ?? 'slide_from_right',
              gestureEnabled: r.gestureEnabled ?? true,
              fullScreenGestureEnabled: r.gestureEnabled ?? true, // swipe back from anywhere on iOS
            }}
          />
        ))}
      </Stack.Navigator>
    </NavigationContainer>
  );
}