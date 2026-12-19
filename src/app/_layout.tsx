import AsyncStorage from '@react-native-async-storage/async-storage';
import { Href, router, Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider, useToast } from '../components/Toast';
import { StoreProvider, useStore } from '../store';
import { colors } from '../theme';

/** Screens anyone can open without signing in. */
const OPEN = ['/welcome', '/finish-sign-in', '/privacy'];
/** Screens only for getting signed in; signed-in members are sent on from them. */
const SIGN_IN_ONLY = ['/welcome', '/finish-sign-in', '/onboarding'];
/** Where someone was headed (an invite link to a profile, say) before they had to sign in. */
const RETURN_KEY = 'iris.afterSignIn';

/** Sends people to sign-in, then profile setup, then where they were going. */
function AuthGate() {
  const { status } = useStore();
  const path = usePathname();

  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'signedOut' && !OPEN.includes(path)) {
      if (path !== '/') AsyncStorage.setItem(RETURN_KEY, path).catch(() => {});
      router.replace('/welcome');
    } else if (status === 'needsProfile' && path !== '/onboarding' && path !== '/privacy') {
      router.replace('/onboarding');
    } else if (status === 'signedIn' && SIGN_IN_ONLY.includes(path)) {
      AsyncStorage.getItem(RETURN_KEY)
        .then((to) => {
          AsyncStorage.removeItem(RETURN_KEY).catch(() => {});
          router.replace((to || '/') as Href);
        })
        .catch(() => router.replace('/'));
    }
  }, [status, path]);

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
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="welcome" options={{ headerShown: false }} />
            <Stack.Screen name="finish-sign-in" options={{ title: 'Signing in' }} />
            <Stack.Screen name="onboarding" options={{ title: '', headerBackVisible: false, gestureEnabled: false }} />
            <Stack.Screen name="edit-profile" options={{ title: 'Edit profile', presentation: 'modal' }} />
            <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
            <Stack.Screen name="exhibition/[id]" options={{ title: 'Exhibition' }} />
            <Stack.Screen name="user/[id]" options={{ headerShown: false }} />
            <Stack.Screen name="feed/friends" options={{ title: 'From your friends' }} />
            <Stack.Screen name="browse/[row]" options={{ title: '' }} />
            <Stack.Screen name="edit/[id]" options={{ title: 'Edit visit', presentation: 'modal' }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
            <Stack.Screen name="privacy" options={{ title: 'Privacy policy' }} />
          </Stack>
          <AuthGate />
          <SyncErrors />
        </ToastProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: { backgroundColor: colors.iris900, alignItems: 'center', justifyContent: 'center' },
});
