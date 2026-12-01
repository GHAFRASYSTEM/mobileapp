// utils/crashReporter.ts
//
// Reports JavaScript errors to the backend (POST /client-errors) so release
// crashes leave a trace we can read in the server logs, and keeps the app
// alive on errors that would otherwise close it in a release build.
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { BASE_URL } from '@/services/api';

type Report = { message: string; stack?: string; isFatal?: boolean; source: string; extra?: Record<string, unknown> };

let sent = 0;
export function reportError(err: unknown, source: string, extra?: Record<string, unknown>, isFatal = false) {
  if (sent > 20) return;           // never flood the server from one session
  sent++;
  const e = err instanceof Error ? err : new Error(String(err));
  const body: Report & Record<string, unknown> = {
    message:  e.message?.slice(0, 1000) ?? 'Unknown error',
    stack:    e.stack?.slice(0, 4000),
    isFatal,
    source,
    extra,
    platform: Platform.OS,
    osVersion: String(Platform.Version),
    appVersion: Constants.expoConfig?.version ?? 'unknown',
  };
  fetch(`${BASE_URL}/client-errors`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {});
}

let installed = false;
export function installGlobalErrorHandler() {
  if (installed) return;
  installed = true;
  const g = globalThis as any;
  const previous = g.ErrorUtils?.getGlobalHandler?.();
  g.ErrorUtils?.setGlobalHandler?.((error: unknown, isFatal?: boolean) => {
    reportError(error, 'global', undefined, !!isFatal);
    // In development keep the red box; in release don't let one error close the app
    if (__DEV__ && previous) previous(error, isFatal);
  });
}
