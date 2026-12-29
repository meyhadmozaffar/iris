import AsyncStorage from '@react-native-async-storage/async-storage';
import { Href, router, Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AccountForm } from '../components/AccountForm';
import { BackButton } from '../components/BackButton';
import { auth } from '../firebase';
import { ToastProvider, useToast } from '../components/Toast';
import { PlansProvider } from '../plans';
import { StoreProvider, useStore } from '../store';
import { colors } from '../theme';

/** Where someone was headed (an invite link to a profile, say) before setting up their profile. */
const RETURN_KEY = 'iris.afterSignIn';

/** Resume the original destination after sign-in or profile creation. */
function AuthGate() {
  const { status, deletion, deleteAccount } = useStore();
  const path = usePathname();

  useEffect(() => {
    if (deletion !== 'idle') return;
    if ((status === 'signedOut' || status === 'needsProfile') && path !== '/onboarding' && path !== '/privacy') {
      // Settings is where you log out, so it isn't somewhere to go back to.
      if (path !== '/' && path !== '/settings') AsyncStorage.setItem(RETURN_KEY, path).catch(() => {});
      router.replace('/onboarding');
    } else if (status === 'signedIn' && path === '/onboarding') {
      AsyncStorage.getItem(RETURN_KEY)
        .then((to) => {
          AsyncStorage.removeItem(RETURN_KEY).catch(() => {});
          router.replace((to || '/') as Href);
        })
        .catch(() => router.replace('/'));
    }
  }, [status, path, deletion]);

  if (deletion === 'retry' && auth.currentUser?.email) {
    return (
      <View style={[StyleSheet.absoluteFill, styles.splash, { backgroundColor: colors.iris50 }]}>
        <AccountForm mode="reauth" onDone={() => deleteAccount().catch(() => {})} />
      </View>
    );
  }

  if (deletion !== 'idle') {
    return (
      <View style={[StyleSheet.absoluteFill, styles.splash]}>
        {deletion === 'running' ? (
          <>
            <ActivityIndicator size="large" color={colors.iris200} />
            <Text style={styles.offline}>Deleting your account…</Text>
          </>
        ) : (
          <>
            <Text style={styles.offline}>Deletion is incomplete. Some data may already be gone. Reconnect and retry to finish.</Text>
            <Pressable onPress={() => deleteAccount().catch(() => {})} style={styles.retry} accessibilityRole="button">
              <Text style={styles.retryText}>Retry deletion</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  if (status !== 'loading') return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.splash]}>
      <ActivityIndicator size="large" color={colors.iris200} />
    </View>
  );
}

/** Shows a toast when something didn't save. */
function SyncErrors() {
  const { syncError, clearSyncError } = useStore();
  const toast = useToast();
  useEffect(() => {
    if (!syncError) return;
    toast({ message: syncError, icon: 'cloud-offline-outline' });
    clearSyncError();
  }, [syncError, clearSyncError, toast]);
  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <PlansProvider>
        <ToastProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerTintColor: colors.iris700,
              headerTitleStyle: { color: colors.ink },
              headerStyle: { backgroundColor: colors.iris50 },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: colors.iris50 },
              headerBackTitle: 'Back',
              // One Back button, top left, on every page outside the main tabs.
              headerLeft: () => <BackButton />,
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="onboarding" options={{ title: '', headerBackVisible: false, headerLeft: () => null, gestureEnabled: false }} />
            <Stack.Screen name="edit-profile" options={{ title: 'Edit profile', presentation: 'modal' }} />
            <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
            <Stack.Screen name="exhibition/[id]" options={{ title: 'Exhibition' }} />
            <Stack.Screen name="plan/[id]" options={{ title: 'Plan' }} />
            <Stack.Screen name="user/[id]" options={{ headerShown: false }} />
            <Stack.Screen name="feed/friends" options={{ title: 'From friends' }} />
            <Stack.Screen name="friends" options={{ title: 'Find friends' }} />
            <Stack.Screen name="connections/[id]" options={{ title: '' }} />
            <Stack.Screen name="browse/[row]" options={{ title: '' }} />
            <Stack.Screen name="edit/[id]" options={{ title: 'Edit visit', presentation: 'modal' }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
            <Stack.Screen name="privacy" options={{ title: 'Privacy policy' }} />
          </Stack>
          <AuthGate />
          <SyncErrors />
        </ToastProvider>
        </PlansProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { backgroundColor: colors.iris900, alignItems: 'center', justifyContent: 'center', padding: 24 },
  offline: { color: colors.white, fontSize: 16, textAlign: 'center' },
  retry: { marginTop: 16, minHeight: 44, paddingHorizontal: 20, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  retryText: { color: colors.iris800, fontWeight: '800' },
});
