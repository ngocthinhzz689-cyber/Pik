import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { authApi, tokenStorage, AuthUser, LoginRequest, RegisterRequest } from '@/services/api';

const DEMO_MODE_KEY = 'auth_demo_mode';

const DEMO_USER: AuthUser = {
  user_id: 1,
  full_name: 'Demo Player',
  email: 'demo@pickmeet.vn',
  phone: '0901234567',
  avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
  level: '3.5',
  status: 'active',
  role_id: 1,
};

export const [AuthProvider, useAuth] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  const storedUserQuery = useQuery({
    queryKey: ['auth-stored-user'],
    queryFn: async () => {
      console.log('[Auth] Checking stored session...');
      const token = await tokenStorage.getToken();
      const storedUser = await tokenStorage.getUser();
      const demoMode = await AsyncStorage.getItem(DEMO_MODE_KEY);

      if (demoMode === 'true') {
        console.log('[Auth] Demo mode active');
        return { user: DEMO_USER, isDemoMode: true };
      }

      if (token && storedUser) {
        console.log('[Auth] Found stored session for:', storedUser.email);
        return { user: storedUser, isDemoMode: false };
      }

      console.log('[Auth] No stored session found');
      return { user: null, isDemoMode: false };
    },
    staleTime: Infinity,
  });

  useEffect(() => {
    if (storedUserQuery.data !== undefined) {
      const { user: storedUser, isDemoMode: demo } = storedUserQuery.data;
      setUser(storedUser);
      setIsAuthenticated(!!storedUser);
      setIsDemoMode(demo);
      setIsLoading(false);
    }
  }, [storedUserQuery.data]);

  const loginMutation = useMutation({
    mutationFn: async (data: LoginRequest) => {
      console.log('[Auth] Attempting login for:', data.email);
      const response = await authApi.login(data);
      if (response.success && response.token && response.user) {
        await tokenStorage.setToken(response.token);
        await tokenStorage.setUser(response.user);
        await AsyncStorage.removeItem(DEMO_MODE_KEY);
        return response.user;
      }
      throw new Error(response.message || 'Đăng nhập thất bại');
    },
    onSuccess: (userData) => {
      console.log('[Auth] Login success:', userData.email);
      setUser(userData);
      setIsAuthenticated(true);
      setIsDemoMode(false);
      queryClient.invalidateQueries({ queryKey: ['auth-stored-user'] });
    },
    onError: (error: Error) => {
      console.log('[Auth] Login error:', error.message);
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterRequest) => {
      console.log('[Auth] Attempting register for:', data.email);
      const response = await authApi.register(data);
      if (response.success && response.token && response.user) {
        await tokenStorage.setToken(response.token);
        await tokenStorage.setUser(response.user);
        await AsyncStorage.removeItem(DEMO_MODE_KEY);
        return response.user;
      }
      throw new Error(response.message || 'Đăng ký thất bại');
    },
    onSuccess: (userData) => {
      console.log('[Auth] Register success:', userData.email);
      setUser(userData);
      setIsAuthenticated(true);
      setIsDemoMode(false);
      queryClient.invalidateQueries({ queryKey: ['auth-stored-user'] });
    },
    onError: (error: Error) => {
      console.log('[Auth] Register error:', error.message);
    },
  });

  const logout = useCallback(async () => {
    console.log('[Auth] Logging out...');
    await tokenStorage.clear();
    await AsyncStorage.removeItem(DEMO_MODE_KEY);
    setUser(null);
    setIsAuthenticated(false);
    setIsDemoMode(false);
    queryClient.clear();
  }, [queryClient]);

  const loginAsDemo = useCallback(async () => {
    console.log('[Auth] Entering demo mode');
    await AsyncStorage.setItem(DEMO_MODE_KEY, 'true');
    setUser(DEMO_USER);
    setIsAuthenticated(true);
    setIsDemoMode(true);
  }, []);

  return {
    user,
    isAuthenticated,
    isLoading,
    isDemoMode,
    login: loginMutation.mutateAsync,
    loginError: loginMutation.error?.message ?? null,
    isLoggingIn: loginMutation.isPending,
    register: registerMutation.mutateAsync,
    registerError: registerMutation.error?.message ?? null,
    isRegistering: registerMutation.isPending,
    logout,
    loginAsDemo,
  };
});
