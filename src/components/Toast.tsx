import { Ionicons } from '@expo/vector-icons';
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, shadow } from '../theme';

export interface ToastOptions {
  message: string;
  icon?: keyof typeof Ionicons.glyphMap;
  /** Usually "Undo". Tapping it runs onAction and dismisses the toast. */
  actionLabel?: string;
  onAction?: () => void;
}

const ToastContext = createContext<((t: ToastOptions) => void) | null>(null);

const VISIBLE_MS = 4500;
/** Clears the bottom tab bar so the toast never covers navigation. */
const TAB_BAR_CLEARANCE = 64;

export function ToastProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<(ToastOptions & { key: number }) | null>(null);
  const [anim] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const hide = useCallback(() => {
    clearTimeout(timer.current);
    Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setToast(null));
  }, [anim]);

  const show = useCallback(
    (t: ToastOptions) => {
      clearTimeout(timer.current);
      setToast({ ...t, key: Date.now() });
      anim.setValue(0);
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 6 }).start();
      AccessibilityInfo.announceForAccessibility?.(t.message);
      timer.current = setTimeout(hide, VISIBLE_MS);
    },
    [anim, hide],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.wrap,
            { bottom: insets.bottom + TAB_BAR_CLEARANCE },
            { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] },
          ]}
        >
          <View style={[styles.toast, shadow]} accessibilityLiveRegion="polite">
            <Ionicons name={toast.icon ?? 'checkmark-circle'} size={20} color={colors.beard} />
            <Text style={styles.message} numberOfLines={2}>
              {toast.message}
            </Text>
            {toast.actionLabel && toast.onAction && (
              <Pressable
                hitSlop={10}
                onPress={() => {
                  toast.onAction?.();
                  hide();
                }}
                accessibilityRole="button"
              >
                <Text style={styles.action}>{toast.actionLabel}</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast must be used inside ToastProvider');
  return show;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: 480, width: '100%', backgroundColor: colors.iris950, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 13 },
  message: { flex: 1, color: colors.white, fontWeight: '600', fontSize: 14 },
  action: { color: colors.beard, fontWeight: '800', fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.6 },
});
