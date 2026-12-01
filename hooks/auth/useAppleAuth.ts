import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { supabase } from '@/constants/supabase';
import { api }      from '@/services/api';
import { useAuth }  from '@/context/AuthContext';

/**
 * Sign in with Apple (iOS).
 *
 * A random nonce is generated per attempt: Apple receives its SHA-256, and
 * Supabase receives the raw value to verify the identity token wasn't replayed.
 * Apple only shares the user's name on the FIRST sign-in, so it is forwarded
 * to the backend to be saved on the profile.
 */
export function useAppleAuth() {
  const { refreshProfile } = useAuth();
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState<string | null>(null);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AppleAuthentication.isAvailableAsync().then(setAvailable).catch(() => setAvailable(false));
  }, []);

  const signIn = async () => {
    try {
      setLoading(true);
      setError(null);

      const rawNonce = Crypto.randomUUID() + Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);

      // 1. Native Apple sheet — throws ERR_REQUEST_CANCELED if dismissed
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      });

      const { identityToken, fullName } = credential;
      if (!identityToken) throw new Error('Apple did not return an identity token');

      const name = [fullName?.givenName, fullName?.middleName, fullName?.familyName]
        .filter(Boolean).join(' ').trim() || undefined;

      // 2. Local Supabase session
      const { data: sessionData, error: sessionError } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token:    identityToken,
        nonce:    rawNonce,
      });
      if (sessionError || !sessionData.session) {
        throw new Error(sessionError?.message ?? 'Could not start your session');
      }

      // 3. Backend creates/updates the member profile (and keeps the name)
      await api.post('/auth/apple', {
        identity_token: identityToken,
        nonce:          rawNonce,
        ...(name ? { full_name: name } : {}),
      });

      // 4. AuthContext re-evaluates; NavigationGuard routes automatically
      await refreshProfile();
    } catch (e: any) {
      if (e?.code === 'ERR_REQUEST_CANCELED' || e?.code === 'ERR_CANCELED') return;
      setError(e?.message ?? 'Apple sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return { loading, error, signIn, available };
}
