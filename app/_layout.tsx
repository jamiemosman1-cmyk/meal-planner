import { AuthProvider, useAuth } from '@/src/providers/AuthProvider';
import { QueryProvider } from '@/src/providers/QueryProvider';
import { darkTheme, lightTheme } from '@/src/theme/colors';
import { Redirect, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, useColorScheme, View } from 'react-native';

function RootNavigator() {
  const { session, initializing } = useAuth();
  const segments = useSegments();
  const t = useColorScheme() === 'dark' ? darkTheme : lightTheme;

  if (initializing) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const inAuthGroup = segments[0] === '(auth)';

  if (!session && !inAuthGroup) return <Redirect href="/(auth)/sign-in" />;
  if (session && inAuthGroup) return <Redirect href="/(tabs)" />;

  const headerOpts = {
    headerShown: true,
    headerStyle: { backgroundColor: t.surface },
    headerTintColor: t.text,
    headerTitleStyle: { color: t.text },
  };

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="recipe/[id]" options={{ ...headerOpts, title: 'Recipe' }} />
      <Stack.Screen name="recipe/edit" options={{ ...headerOpts, presentation: 'modal', title: 'Recipe' }} />
      <Stack.Screen name="profile" options={{ ...headerOpts, title: 'Edit profile' }} />
      <Stack.Screen name="ingredients" options={{ ...headerOpts, title: 'Manage ingredients' }} />
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme();

  return (
    <QueryProvider>
      <AuthProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <RootNavigator />
      </AuthProvider>
    </QueryProvider>
  );
}