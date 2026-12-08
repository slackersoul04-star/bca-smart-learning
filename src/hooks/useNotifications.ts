import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { AppNotification } from '../types/academic';
import {
  getPushAlertsState,
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
} from '../utils/pushNotifications';

function getReadStorageKey(userId: string | null): string {
  return `bca_read_notifications_v1_${userId ?? 'guest'}`;
}

function loadReadIds(userId: string | null): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(getReadStorageKey(userId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveReadIds(userId: string | null, ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    const arr = Array.from(ids).slice(-120);
    window.localStorage.setItem(getReadStorageKey(userId), JSON.stringify(arr));
  } catch {
    // ignore storage quota errors
  }
}

export function usePushAlerts(userId: string | null) {
  const [supported, setSupported] = useState(true);
  const [permission, setPermission] = useState<
    NotificationPermission | 'unsupported'
  >('default');
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const refreshStatus = useCallback(async () => {
    const status = await getPushAlertsState();
    setSupported(status.supported);
    setPermission(status.permission);
    setSubscribed(status.subscribed);
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus, userId]);

  const enablePhoneAlerts = useCallback(async () => {
    setBusy(true);
    setFeedback(null);
    const res = await subscribeToPushNotifications(userId);
    setPermission(res.permission);
    setSubscribed(res.subscribed);
    setFeedback({
      type: res.ok ? 'success' : 'error',
      message: res.message,
    });
    setBusy(false);
    return res;
  }, [userId]);

  const disablePhoneAlerts = useCallback(async () => {
    setBusy(true);
    setFeedback(null);
    const res = await unsubscribeFromPushNotifications();
    if (res.ok) {
      setSubscribed(false);
    }
    setFeedback({
      type: res.ok ? 'success' : 'error',
      message: res.message,
    });
    setBusy(false);
    return res;
  }, []);

  const togglePhoneAlerts = useCallback(async () => {
    if (subscribed) {
      return disablePhoneAlerts();
    }
    return enablePhoneAlerts();
  }, [subscribed, disablePhoneAlerts, enablePhoneAlerts]);

  return {
    supported,
    permission,
    subscribed,
    busy,
    feedback,
    clearFeedback: () => setFeedback(null),
    enablePhoneAlerts,
    disablePhoneAlerts,
    togglePhoneAlerts,
    refreshStatus,
  };
}

export function useAppNotifications(userId: string | null) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(() =>
    loadReadIds(userId)
  );

  useEffect(() => {
    setReadIds(loadReadIds(userId));
  }, [userId]);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: fetchErr } = await supabase
      .from('app_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);

    if (fetchErr) {
      setError(fetchErr.message);
      setLoading(false);
      return;
    }

    setNotifications((data as AppNotification[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchNotifications();

    const channel = supabase
      .channel('app_notifications_feed')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'app_notifications' },
        (payload) => {
          const inserted = payload.new as AppNotification | undefined;
          if (!inserted?.id) return;
          setNotifications((prev) => {
            if (prev.some((n) => n.id === inserted.id)) return prev;
            return [inserted, ...prev].slice(0, 30);
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.has(n.id)).length,
    [notifications, readIds]
  );

  const markAsRead = useCallback(
    (id: string) => {
      setReadIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        saveReadIds(userId, next);
        return next;
      });
    },
    [userId]
  );

  const markAllAsRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const n of notifications) {
        next.add(n.id);
      }
      saveReadIds(userId, next);
      return next;
    });
  }, [notifications, userId]);

  return {
    notifications,
    loading,
    error,
    readIds,
    unreadCount,
    refetch: fetchNotifications,
    markAsRead,
    markAllAsRead,
  };
}
