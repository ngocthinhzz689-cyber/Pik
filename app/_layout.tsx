import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AppProvider } from "@/providers/AppProvider";
import { AuthProvider, useAuth } from "@/providers/AuthProvider";
import Colors from "@/constants/colors";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function AuthGate() {
  const { isAuthenticated, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const firstSegment = segments[0] as string;
    const inAuthGroup = firstSegment === 'login' || firstSegment === 'register';

    if (!isAuthenticated && !inAuthGroup) {
      console.log('[AuthGate] Not authenticated, redirecting to login');
      router.replace('/login' as any);
    } else if (isAuthenticated && inAuthGroup) {
      console.log('[AuthGate] Authenticated, redirecting to home');
      router.replace('/(tabs)/' as any);
    }
  }, [isAuthenticated, isLoading, segments]);

  if (isLoading) {
    return (
      <View style={layoutStyles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return null;
}

function RootLayoutNav() {
  return (
    <>
      <AuthGate />
      <Stack
        screenOptions={{
          headerBackTitle: "Quay lại",
          headerTintColor: Colors.primary,
        }}
      >
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false }} />
        <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen
          name="court-detail"
          options={{
            title: "Chi tiết sân",
            presentation: "card",
          }}
        />
        <Stack.Screen
          name="match-scoring"
          options={{
            title: "Ghi điểm",
            presentation: "modal",
            headerStyle: { backgroundColor: Colors.background },
          }}
        />
        <Stack.Screen
          name="match-swipe"
          options={{
            title: "Tìm đối thủ",
            presentation: "card",
          }}
        />
        <Stack.Screen
          name="tournament-detail"
          options={{
            title: "Chi tiết giải đấu",
            presentation: "card",
          }}
        />
        <Stack.Screen
          name="player-detail"
          options={{
            title: "Hồ sơ người chơi",
            presentation: "card",
          }}
        />
        <Stack.Screen
          name="schedule-create"
          options={{
            title: "Tạo lịch chơi",
            presentation: "modal",
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            title: "Cài đặt",
            presentation: "card",
          }}
        />
      </Stack>
    </>
  );
}

const layoutStyles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
});

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView>
        <AuthProvider>
          <AppProvider>
            <RootLayoutNav />
          </AppProvider>
        </AuthProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}