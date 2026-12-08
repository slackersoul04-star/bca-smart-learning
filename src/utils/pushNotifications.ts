import { supabase } from '../lib/supabase';

export const VAPID_PUBLIC_KEY =
  'BBhcWseTodTcyqwgeWR8aFHL3KIo4zpAMvAmAwezsCwduBzfCFg4W3CAzZg78HDjs4amN8cduWCaiF3quRj_ank';

export interface PushStatusResult {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  endpoint: string | null;
}

export interface SubscribePushResult {
  ok: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  message: string;
}

export interface PublishAppNotificationInput {
  title: string;
  body: string;
  subject_code?: string | null;
  material_type:
    | 'notes'
    | 'pdf'
    | 'image'
    | 'solution_image'
    | 'link'
    | 'question_book'
    | 'question_bank'
    | 'quiz'
    | 'exam_alert'
    | 'custom';
  target_route?: string | null;
}

/**
 * Converts a base64url-encoded VAPID public key into a Uint8Array backed by ArrayBuffer.
 */
export function urlBase64ToUint8Array(
  base64String: string
): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);

  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

async function getReadyRegistration(): Promise<ServiceWorkerRegistration> {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Service Worker is not supported in this browser.');
  }
  // Ensure /sw.js is registered even if startup registration was delayed
  const existing = await navigator.serviceWorker.getRegistration('/');
  if (!existing) {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  }
  return navigator.serviceWorker.ready;
}

export async function getPushAlertsState(): Promise<PushStatusResult> {
  if (!isWebPushSupported()) {
    return {
      supported: false,
      permission: 'unsupported',
      subscribed: false,
      endpoint: null,
    };
  }

  const permission = Notification.permission;
  try {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (!existing) {
      return {
        supported: true,
        permission,
        subscribed: false,
        endpoint: null,
      };
    }
    const sub = await existing.pushManager.getSubscription();
    return {
      supported: true,
      permission,
      subscribed: Boolean(sub && permission === 'granted'),
      endpoint: sub?.endpoint ?? null,
    };
  } catch {
    return {
      supported: true,
      permission,
      subscribed: false,
      endpoint: null,
    };
  }
}

async function upsertSubscriptionToSupabase(
  subJson: PushSubscriptionJSON,
  userId?: string | null
): Promise<{ ok: boolean; error?: string }> {
  const endpoint = subJson.endpoint;
  const p256dh = subJson.keys?.p256dh;
  const auth = subJson.keys?.auth;

  if (!endpoint || !p256dh || !auth) {
    return {
      ok: false,
      error: 'Push subscription returned incomplete encryption keys.',
    };
  }

  const basePayload: Record<string, unknown> = {
    endpoint,
    p256dh,
    auth,
  };
  if (userId) {
    basePayload.user_id = userId;
  }

  const { error } = await supabase
    .from('push_subscriptions')
    .upsert(basePayload, { onConflict: 'endpoint' });

  if (!error) {
    return { ok: true };
  }

  // Retry without optional user_id if schema only stores endpoint/p256dh/auth
  if (userId && /user_id|column/i.test(error.message)) {
    const retry = await supabase
      .from('push_subscriptions')
      .upsert({ endpoint, p256dh, auth }, { onConflict: 'endpoint' });
    if (!retry.error) {
      return { ok: true };
    }
    return { ok: false, error: retry.error.message };
  }

  return { ok: false, error: error.message };
}

/**
 * Requests notification permission, subscribes via PushManager with VAPID public key,
 * and upserts { endpoint, p256dh, auth } into Supabase push_subscriptions.
 */
export async function subscribeToPushNotifications(
  userId?: string | null
): Promise<SubscribePushResult> {
  if (!isWebPushSupported()) {
    return {
      ok: false,
      permission: 'unsupported',
      subscribed: false,
      message:
        'Background push notifications require Chrome, Edge, or an installed Home Screen web app.',
    };
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        ok: false,
        permission,
        subscribed: false,
        message:
          permission === 'denied'
            ? 'Notification permission is blocked. Enable notifications in your browser site settings.'
            : 'Notification permission was dismissed.',
      };
    }

    const registration = await getReadyRegistration();
    const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
    } else {
      // Re-verify existing subscription key compatibility if needed
      const currentKey = subscription.options?.applicationServerKey;
      if (currentKey) {
        const currentBytes = new Uint8Array(currentKey);
        const mismatch =
          currentBytes.length !== applicationServerKey.length ||
          currentBytes.some((b, idx) => b !== applicationServerKey[idx]);
        if (mismatch) {
          await subscription.unsubscribe();
          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey,
          });
        }
      }
    }

    const subJson = subscription.toJSON();
    const saved = await upsertSubscriptionToSupabase(subJson, userId);

    if (!saved.ok) {
      return {
        ok: false,
        permission,
        subscribed: false,
        message: `Subscribed on device, but failed to save to Supabase: ${saved.error ?? 'Unknown error'}`,
      };
    }

    return {
      ok: true,
      permission,
      subscribed: true,
      message:
        'Phone alerts enabled! You will receive background alerts even when the browser is closed.',
    };
  } catch (err) {
    return {
      ok: false,
      permission:
        typeof Notification !== 'undefined' ? Notification.permission : 'default',
      subscribed: false,
      message:
        err instanceof Error
          ? err.message
          : 'Could not enable background phone alerts on this device.',
    };
  }
}

export async function unsubscribeFromPushNotifications(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isWebPushSupported()) {
    return { ok: true, message: 'Phone alerts are off.' };
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration('/');
    const sub = await registration?.pushManager.getSubscription();
    if (sub) {
      await supabase
        .from('push_subscriptions')
        .delete()
        .eq('endpoint', sub.endpoint);
      await sub.unsubscribe();
    }
    return { ok: true, message: 'Phone alerts turned off for this device.' };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : 'Unable to unsubscribe device.',
    };
  }
}

/**
 * Inserts a notification row into Supabase `app_notifications`,
 * triggering the Supabase webhook to broadcast background Web Push alerts.
 */
export async function publishAppNotification(
  input: PublishAppNotificationInput
): Promise<{ ok: boolean; error?: string }> {
  const title = input.title.trim();
  const body = input.body.trim();
  if (!title || !body) {
    return { ok: false, error: 'Notification title and body are required.' };
  }

  const payload = {
    title,
    body,
    subject_code: input.subject_code ? input.subject_code.trim() : null,
    material_type: input.material_type,
    target_route: input.target_route?.trim() || '/',
  };

  const { error } = await supabase.from('app_notifications').insert(payload);
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
