const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN as string | undefined;
const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
const POSTHOG_HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || 'https://eu.i.posthog.com';
const APP_VERSION = '1.0.0';

let sentryInitialized = false;
let posthogInitialized = false;
let sentryApi: typeof import('@sentry/react') | null = null;
let posthogApi: typeof import('posthog-js').default | null = null;

interface CookieConsent {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp: string;
}

function getCookieConsent(): CookieConsent | null {
  try {
    const stored = localStorage.getItem('conecta-rank-cookie-consent');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed?.timestamp) return parsed;
    }
  } catch {}
  return null;
}

export async function initSentry(): Promise<void> {
  if (sentryInitialized || !SENTRY_DSN) return;
  try {
    const Sentry = await import('@sentry/react');
    Sentry.init({
      dsn: SENTRY_DSN,
      environment: import.meta.env.MODE,
      release: `conecta-rank@${APP_VERSION}`,
      tracesSampleRate: 0.2,
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1.0,
      beforeSendTransaction(event) {
        if (event.transaction === '/healthz') return null;
        return event;
      },
    });
    sentryApi = Sentry;
    sentryInitialized = true;
  } catch (err) {
    console.warn('[monitoring] Sentry não foi inicializado:', err);
  }
}

export async function initPosthog(): Promise<void> {
  if (posthogInitialized || !POSTHOG_KEY) return;
  const consent = getCookieConsent();
  if (!consent?.analytics) {
    return;
  }
  try {
    const mod = await import('posthog-js');
    const posthog = mod.default;
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      person_profiles: 'identified_only',
      capture_pageview: true,
      capture_pageleave: true,
      opt_out_capturing_by_default: false,
      disable_session_recording: true,
    });
    posthogApi = posthog;
    posthogInitialized = true;
  } catch (err) {
    console.warn('[monitoring] PostHog não foi inicializado:', err);
  }
}

export async function reinitPosthogIfConsented(): Promise<void> {
  if (posthogInitialized) return;
  await initPosthog();
}

export function identifyUser(user: { id: string; email?: string; fullName?: string }): void {
  if (posthogInitialized && posthogApi && user.id) {
    posthogApi.identify(user.id, {
      email: user.email,
      name: user.fullName
    });
  }
  if (sentryInitialized && sentryApi && user.id) {
    sentryApi.setUser({
      id: user.id,
      email: user.email,
      username: user.fullName
    });
  }
}

export function resetUser(): void {
  if (posthogInitialized && posthogApi) {
    posthogApi.reset();
  }
  if (sentryInitialized && sentryApi) {
    sentryApi.setUser(null);
  }
}

export function trackEvent(eventName: string, properties?: Record<string, unknown>): void {
  if (posthogInitialized && posthogApi) {
    posthogApi.capture(eventName, properties);
  }
}

export function captureError(err: unknown, context?: Record<string, unknown>): void {
  if (sentryInitialized && sentryApi) {
    if (err instanceof Error) {
      sentryApi.captureException(err, { extra: context });
    } else {
      sentryApi.captureMessage(String(err), { extra: context, level: 'error' });
    }
  } else {
    console.error('[monitoring]', err, context);
  }
}

export function addBreadcrumb(category: string, message: string, data?: Record<string, unknown>): void {
  if (sentryInitialized && sentryApi) {
    sentryApi.addBreadcrumb({ category, message, data, level: 'info' });
  }
}

export const isSentryEnabled = (): boolean => sentryInitialized;
export const isPosthogEnabled = (): boolean => posthogInitialized;
