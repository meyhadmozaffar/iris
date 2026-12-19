import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '../components/Toast';
import { StoreProvider } from '../store';
import { colors } from '../theme';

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
            <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
            <Stack.Screen name="exhibition/[id]" options={{ title: 'Exhibition' }} />
            <Stack.Screen name="user/[id]" options={{ headerShown: false }} />
            <Stack.Screen name="feed/friends" options={{ title: 'From your friends' }} />
            <Stack.Screen name="browse/[row]" options={{ title: '' }} />
            <Stack.Screen name="edit/[id]" options={{ title: 'Edit visit', presentation: 'modal' }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
            <Stack.Screen name="privacy" options={{ title: 'Privacy policy' }} />
          </Stack>
        </ToastProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
