import AsyncStorage from '@react-native-async-storage/async-storage';

// PickMeet Backend - localhost cho web/emulator; đổi sang IP máy (vd: 192.168.x.x:5100) khi test trên điện thoại thật
export const API_BASE_URL = 'http://localhost:65453';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';

export interface AuthUser {
  user_id: number;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  level: string | null;
  status: string;
  role_id: number | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  level?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: AuthUser;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  otp: string;
  newPassword: string;
}

// Tinder-style matching DTOs from ASP.NET backend
export interface PlayerCard {
  userId: number;
  fullName: string;
  avatarUrl?: string | null;
  level?: string | null;
  distanceKm: number;
  availableTime?: string | null;
  compatibilityScore: number;
}

export interface SwipeResult {
  isMatch: boolean;
  matchId?: number | null;
  recommendedCourts?: {
    courtId: number;
    courtName?: string | null;
    address?: string | null;
    distanceKm: number;
  }[] | null;
}

async function getHeaders(): Promise<Record<string, string>> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const headers = await getHeaders();
  const url = `${API_BASE_URL}${endpoint}`;

  console.log(`[API] ${options.method || 'GET'} ${url}`);

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...headers,
        ...((options.headers as Record<string, string>) || {}),
      },
    });

    let data: any;
    try {
      const text = await response.text();
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: `HTTP ${response.status}` };
    }
    console.log(`[API] Response:`, data);

    if (!response.ok) {
      throw new Error(data.message || data.detail || data.title || `HTTP ${response.status}`);
    }

    return data as T;
  } catch (error: any) {
    console.log(`[API] Error:`, error.message);
    throw error;
  }
}

export const authApi = {
  login: (data: LoginRequest) =>
    apiRequest<AuthResponse>('/api/Auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  register: (data: RegisterRequest) =>
    apiRequest<AuthResponse>('/api/Auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getProfile: () => apiRequest<{ success: boolean; user: AuthUser }>('/api/Auth/profile'),

  updateProfile: (data: Partial<AuthUser>) =>
    apiRequest<AuthResponse>('/api/Auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  forgotPassword: (data: ForgotPasswordRequest) =>
    apiRequest<{ success: boolean; message: string }>('/api/Auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  resetPassword: (data: ResetPasswordRequest) =>
    apiRequest<AuthResponse>('/api/Auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const courtsApi = {
  getAll: () => apiRequest<{ success: boolean; courts: any[] }>('/api/Court'),
  getNearby: (lat: number, lng: number, radiusKm: number = 10) =>
    apiRequest<any[]>(`/api/Court/nearby?lat=${lat}&lng=${lng}&radiusKm=${radiusKm}`),
  getById: (id: string) => apiRequest<{ success: boolean; court: any }>(`/courts/${id}`),
  getSchedules: (courtId: string, date: string) =>
    apiRequest<{ success: boolean; schedules: any[] }>(`/courts/${courtId}/schedules?date=${date}`),
};

export const matchesApi = {
  getAll: () => apiRequest<{ success: boolean; matches: any[] }>('/matches'),
  getById: (id: string) => apiRequest<{ success: boolean; match: any }>(`/matches/${id}`),
  create: (data: any) =>
    apiRequest<{ success: boolean; match: any }>('/matches', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateScore: (id: string, data: any) =>
    apiRequest<{ success: boolean }>(`/matches/${id}/score`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  join: (id: string) =>
    apiRequest<{ success: boolean }>(`/matches/${id}/join`, {
      method: 'POST',
    }),
};

export const tournamentsApi = {
  getAll: () => apiRequest<{ success: boolean; tournaments: any[] }>('/tournaments'),
  getById: (id: string) => apiRequest<{ success: boolean; tournament: any }>(`/tournaments/${id}`),
  register: (id: string) =>
    apiRequest<{ success: boolean }>(`/tournaments/${id}/register`, {
      method: 'POST',
    }),
};

export const playersApi = {
  getAll: () => apiRequest<{ success: boolean; players: any[] }>('/players'),
  getById: (id: string) => apiRequest<{ success: boolean; player: any }>(`/players/${id}`),
  sendFriendRequest: (id: string) =>
    apiRequest<{ success: boolean }>(`/players/${id}/friend-request`, {
      method: 'POST',
    }),
};

export const rankingsApi = {
  getAll: () => apiRequest<{ success: boolean; rankings: any[] }>('/rankings'),
};

export const bookingsApi = {
  create: (data: any) =>
    apiRequest<{ success: boolean; booking: any }>('/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getMyBookings: () => apiRequest<{ success: boolean; bookings: any[] }>('/bookings/me'),
};

// ========== PickMeet Backend API (ASP.NET Core) ==========

export const pickMeetApi = {
  // User
  updateLocation: (userId: number, latitude: number, longitude: number) =>
    apiRequest<void>(`/api/User/${userId}/location`, {
      method: 'PUT',
      body: JSON.stringify({ latitude, longitude }),
    }),
  getProfile: (userId: number) =>
    apiRequest<{ userId: number; fullName: string; email?: string; level?: string; latitude?: number; longitude?: number; isLookingForMatch?: boolean }>(`/api/User/${userId}`),

  // Upload avatar (multipart/form-data)
  uploadAvatar: async (userId: number, uri: string): Promise<{ avatarUrl: string }> => {
    const url = `${API_BASE_URL}/api/Profile/${userId}/avatar`;

    const token = await AsyncStorage.getItem(TOKEN_KEY);
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const fileName = uri.split('/').pop() || 'avatar.jpg';
    const match = /\.(\w+)$/.exec(fileName);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    const form = new FormData();
    form.append('file', {
      uri,
      name: fileName,
      type,
    } as any);

    console.log('[API] POST', url, '(upload avatar)');
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: form,
    });

    const text = await res.text();
    const data = text ? JSON.parse(text) : {};

    if (!res.ok) {
      throw new Error(data.message || `HTTP ${res.status}`);
    }

    return data as { avatarUrl: string };
  },

  // Match
  findOpponent: (userId: number, preferredTime: string, durationMinutes = 60) =>
    apiRequest<{ matchId?: number; message?: string; recommendedCourts?: { courtId: number; courtName: string; address: string }[] }>('/api/Match/find-opponent', {
      method: 'POST',
      body: JSON.stringify({ userId, preferredTime, durationMinutes }),
    }),
  getMatchStatus: (matchId: number) =>
    apiRequest<{ matchId: number; status: string; matchDate?: string; startTime?: string; endTime?: string; courtId?: number; courtName?: string; playerIds: number[] }>(`/api/Match/${matchId}/status`),
  getMatchDetails: (matchId: number) =>
    apiRequest<{ matchId: number; matchDate?: string; startTime?: string; endTime?: string; status?: string; courtId?: number; players: { userId: number; fullName: string; level?: string }[] }>(`/api/Match/${matchId}`),

  // Swipe-style opponent matching
  getNearbyPlayers: (userId: number, lat?: number, lng?: number, maxResults: number = 20) => {
    const params = new URLSearchParams({ userId: String(userId), maxResults: String(maxResults) });
    if (lat !== undefined) params.append('lat', String(lat));
    if (lng !== undefined) params.append('lng', String(lng));
    return apiRequest<PlayerCard[]>(`/api/Match/nearby-players?${params.toString()}`);
  },

  swipe: (fromUserId: number, toUserId: number, action: 'like' | 'skip') =>
    apiRequest<SwipeResult>('/api/Match/swipe', {
      method: 'POST',
      body: JSON.stringify({ fromUserId, toUserId, action }),
    }),

  // Court
  getNearbyCourts: (lat: number, lng: number, radiusKm = 10) =>
    apiRequest<{ courtId: number; courtName: string; address?: string; distanceKm: number }[]>(`/api/Court/nearby?lat=${lat}&lng=${lng}&radiusKm=${radiusKm}`),
  getCourtSchedule: (courtId: number, date: string) =>
    apiRequest<any[]>(`/api/Court/${courtId}/schedule?date=${date}`),
  bookCourt: (courtId: number, userId: number, matchId: number, bookingDate: string, startTime: string, endTime: string) =>
    apiRequest<{ bookingId: number }>(`/api/Court/${courtId}/book`, {
      method: 'POST',
      body: JSON.stringify({ userId, matchId, bookingDate, startTime, endTime }),
    }),

  // Chat
  sendMessage: (matchId: number, userId: number, message: string) =>
    apiRequest<{ messageId: number; matchId: number; userId: number; message: string; sentAt: string }>(`/api/match/${matchId}/Chat`, {
      method: 'POST',
      body: JSON.stringify({ userId, message }),
    }),
  getChatHistory: (matchId: number) =>
    apiRequest<{ messageId: number; userId: number; message: string; sentAt: string }[]>(`/api/match/${matchId}/Chat`),
};

export const tokenStorage = {
  getToken: () => AsyncStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => AsyncStorage.setItem(TOKEN_KEY, token),
  removeToken: () => AsyncStorage.removeItem(TOKEN_KEY),
  getUser: async (): Promise<AuthUser | null> => {
    const raw = await AsyncStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },
  setUser: (user: AuthUser) => AsyncStorage.setItem(USER_KEY, JSON.stringify(user)),
  removeUser: () => AsyncStorage.removeItem(USER_KEY),
  clear: async () => {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  },
};
