import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { useEffect, useRef } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { useColorScheme }  from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { SplashGate }      from '@/components/Screens/SplashGate';
import KenteBorder from '@/components/ui/KenteBorder';
import { NotificationProvider } from '@/context/NotificationContext';
import { AppConfigProvider, useAppConfig } from '@/context/AppConfigContext';
import { StripeProvider } from '@stripe/stripe-react-native';
import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { installGlobalErrorHandler, reportError } from '@/utils/crashReporter';

installGlobalErrorHandler();

// Any error while rendering a screen lands here instead of closing the app.
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  useEffect(() => { reportError(error, 'render'); }, [error]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12, backgroundColor: '#F7F6F2' }}>
      <Ionicons name="refresh-circle-outline" size={56} color="#006B3F" />
      <Text style={{ fontSize: 20, fontWeight: '800', color: '#1A1A18', textAlign: 'center' }}>Something went wrong</Text>
      <Text style={{ fontSize: 14, color: '#5A5950', textAlign: 'center', lineHeight: 20 }}>
        Sorry about that. Please try again — if it keeps happening, restart the app.
      </Text>
      <TouchableOpacity onPress={() => { retry(); }} style={{ marginTop: 8, backgroundColor: '#006B3F', borderRadius: 14, paddingHorizontal: 28, paddingVertical: 14 }}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Try again</Text>
      </TouchableOpacity>
    </View>
  );
}


function NavigationGuard() {
  const { state } = useAuth();
  const router    = useRouter();
  const segments  = useSegments();
  const mounted   = useRef(false);

  useEffect(() => { mounted.current = true; }, []);

  useEffect(() => {
    if (!mounted.current)           return;
    if (state.status === 'loading') return;

    const inAuth = segments[0] === '(auth)';
    const inHome = segments[0] === '(tabs)' && segments[1] === '(home)';

    switch (state.status) {
      case 'authenticated':
        if (!inHome) router.replace('/(tabs)/(home)' as any);
        break;
      case 'needs_profile':
        router.replace({
          pathname: '/(auth)/SignUp',
          params: { name: state.name, email: state.email, photoUrl: state.photoUrl },
        });
        break;
      case 'unauthenticated':
        if (!inAuth) router.replace('/(auth)/SignIn');
        break;
    }
  }, [state.status, mounted.current]);

  // Card / account section switched off from the dashboard → keep members out
  const { card_section_enabled } = useAppConfig();
  useEffect(() => {
    if (card_section_enabled || state.status !== 'authenticated') return;
    // Profile editing stays reachable; the card, dues and transactions don't
    const inCard = (segments[0] === '(account)' && segments[1] !== 'profile')
      || (segments[0] === '(tabs)' && segments[1] === '(card)');
    if (inCard) router.replace('/(tabs)/(home)' as any);
  }, [card_section_enabled, segments, state.status]);

  return null;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <AuthProvider>
      <AppConfigProvider>
        <StripeProvider
          publishableKey="pk_live_51TJEPKRIC5ZHGbcCBkBi04zFyC1lzHkRBB8jWOHjhRn9VN8pi5sctwHipdOGC6YMNbA0Dg0KgY5sLDclZhvy9NcQ00Pqmsg7CQ"
        >
          <NotificationProvider>
            <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
              <Stack>
                <Stack.Screen name="(auth)"       options={{ headerShown: false, animation: 'none' }} />
                <Stack.Screen name="(tabs)"       options={{ headerShown: false, animation: 'none' }} />
                <Stack.Screen name="(standalone)" options={{ headerShown: false }} />
                <Stack.Screen name="(account)"    options={{ headerShown: false }} />
              </Stack>

              {/* Kente border — sits above all screens, never intercepts touches */}
              <KenteBorder />

              <NavigationGuard />
              <SplashGate />
              <StatusBar style="auto" />
            </ThemeProvider>
          </NotificationProvider>
        </StripeProvider>
      </AppConfigProvider>
    </AuthProvider>
  );
}
