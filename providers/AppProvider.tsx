import { useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import createContextHook from '@nkzw/create-context-hook';
import { Match, Schedule, Tournament, UserStats } from '@/types';
import { matches as mockMatches } from '@/mocks/matches';
import { schedules as mockSchedules } from '@/mocks/tournaments';
import { tournaments as mockTournaments } from '@/mocks/tournaments';
import { userStats as mockUserStats } from '@/mocks/userStats';

const FAVORITES_KEY = 'pickleball_favorites';
const SCHEDULES_KEY = 'pickleball_schedules';
const MATCHES_KEY = 'pickleball_matches';
const TOURNAMENTS_KEY = 'pickleball_tournaments';
const USER_STATS_KEY = 'pickleball_user_stats';
const FRIENDS_KEY = 'pickleball_friends';

export const [AppProvider, useApp] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [favorites, setFavorites] = useState<string[]>([]);
  const [userSchedules, setUserSchedules] = useState<Schedule[]>([]);
  const [userMatches, setUserMatches] = useState<Match[]>([]);
  const [userTournaments, setUserTournaments] = useState<Tournament[]>(mockTournaments);
  const [userStats, setUserStats] = useState<UserStats>(mockUserStats);
  const [friendRequests, setFriendRequests] = useState<string[]>([]);

  const favoritesQuery = useQuery({
    queryKey: ['favorites'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(FAVORITES_KEY);
      return stored ? JSON.parse(stored) as string[] : [];
    },
  });

  const schedulesQuery = useQuery({
    queryKey: ['schedules'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(SCHEDULES_KEY);
      return stored ? JSON.parse(stored) as Schedule[] : mockSchedules;
    },
  });

  const matchesQuery = useQuery({
    queryKey: ['matches'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(MATCHES_KEY);
      return stored ? JSON.parse(stored) as Match[] : mockMatches;
    },
  });

  const tournamentsQuery = useQuery({
    queryKey: ['tournaments-data'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(TOURNAMENTS_KEY);
      return stored ? JSON.parse(stored) as Tournament[] : mockTournaments;
    },
  });

  const statsQuery = useQuery({
    queryKey: ['user-stats'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(USER_STATS_KEY);
      return stored ? JSON.parse(stored) as UserStats : mockUserStats;
    },
  });

  const friendsQuery = useQuery({
    queryKey: ['friends'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(FRIENDS_KEY);
      return stored ? JSON.parse(stored) as string[] : [];
    },
  });

  useEffect(() => {
    if (favoritesQuery.data) setFavorites(favoritesQuery.data);
  }, [favoritesQuery.data]);

  useEffect(() => {
    if (schedulesQuery.data) setUserSchedules(schedulesQuery.data);
  }, [schedulesQuery.data]);

  useEffect(() => {
    if (matchesQuery.data) setUserMatches(matchesQuery.data);
  }, [matchesQuery.data]);

  useEffect(() => {
    if (tournamentsQuery.data) setUserTournaments(tournamentsQuery.data);
  }, [tournamentsQuery.data]);

  useEffect(() => {
    if (statsQuery.data) setUserStats(statsQuery.data);
  }, [statsQuery.data]);

  useEffect(() => {
    if (friendsQuery.data) setFriendRequests(friendsQuery.data);
  }, [friendsQuery.data]);

  const saveFavorites = useMutation({
    mutationFn: async (newFavorites: string[]) => {
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(newFavorites));
      return newFavorites;
    },
  });

  const saveSchedules = useMutation({
    mutationFn: async (newSchedules: Schedule[]) => {
      await AsyncStorage.setItem(SCHEDULES_KEY, JSON.stringify(newSchedules));
      return newSchedules;
    },
  });

  const saveMatches = useMutation({
    mutationFn: async (newMatches: Match[]) => {
      await AsyncStorage.setItem(MATCHES_KEY, JSON.stringify(newMatches));
      return newMatches;
    },
  });

  const saveTournaments = useMutation({
    mutationFn: async (newTournaments: Tournament[]) => {
      await AsyncStorage.setItem(TOURNAMENTS_KEY, JSON.stringify(newTournaments));
      return newTournaments;
    },
  });

  const saveStats = useMutation({
    mutationFn: async (newStats: UserStats) => {
      await AsyncStorage.setItem(USER_STATS_KEY, JSON.stringify(newStats));
      return newStats;
    },
  });

  const saveFriends = useMutation({
    mutationFn: async (newFriends: string[]) => {
      await AsyncStorage.setItem(FRIENDS_KEY, JSON.stringify(newFriends));
      return newFriends;
    },
  });

  const toggleFavorite = useCallback((courtId: string) => {
    setFavorites(prev => {
      const updated = prev.includes(courtId)
        ? prev.filter(id => id !== courtId)
        : [...prev, courtId];
      saveFavorites.mutate(updated);
      return updated;
    });
  }, [saveFavorites]);

  const addSchedule = useCallback((schedule: Schedule) => {
    setUserSchedules(prev => {
      const updated = [...prev, schedule];
      saveSchedules.mutate(updated);
      return updated;
    });
  }, [saveSchedules]);

  const removeSchedule = useCallback((scheduleId: string) => {
    setUserSchedules(prev => {
      const updated = prev.filter(s => s.id !== scheduleId);
      saveSchedules.mutate(updated);
      return updated;
    });
  }, [saveSchedules]);

  const isFavorite = useCallback((courtId: string) => {
    return favorites.includes(courtId);
  }, [favorites]);

  const updateMatchResult = useCallback((matchId: string, scores: Array<{ team1: number; team2: number }>, winnerId?: number) => {
    console.log('[App] Updating match result:', matchId, scores);
    setUserMatches(prev => {
      const updated = prev.map(m => {
        if (m.id === matchId) {
          return { ...m, scores, status: 'completed' as const };
        }
        return m;
      });
      saveMatches.mutate(updated);
      return updated;
    });

    setUserStats(prev => {
      const t1Wins = scores.filter(g => g.team1 > g.team2).length;
      const t2Wins = scores.filter(g => g.team2 > g.team1).length;
      const won = t1Wins > t2Wins;
      const totalPoints = scores.reduce((sum, g) => sum + g.team1 + g.team2, 0);

      const newStats: UserStats = {
        ...prev,
        totalMatches: prev.totalMatches + 1,
        wins: prev.wins + (won ? 1 : 0),
        losses: prev.losses + (won ? 0 : 1),
        winRate: Math.round(((prev.wins + (won ? 1 : 0)) / (prev.totalMatches + 1)) * 100),
        currentStreak: won ? prev.currentStreak + 1 : 0,
        longestStreak: won ? Math.max(prev.longestStreak, prev.currentStreak + 1) : prev.longestStreak,
        totalPoints: prev.totalPoints + totalPoints,
        averagePointsPerGame: Math.round((prev.totalPoints + totalPoints) / (prev.totalMatches + 1)),
        xp: Math.min(prev.xp + (won ? 50 : 20), prev.xpToNext),
      };
      saveStats.mutate(newStats);
      return newStats;
    });
  }, [saveMatches, saveStats]);

  const addNewMatch = useCallback((match: Match) => {
    console.log('[App] Adding new match:', match.id);
    setUserMatches(prev => {
      const updated = [match, ...prev];
      saveMatches.mutate(updated);
      return updated;
    });
  }, [saveMatches]);

  const registerTournament = useCallback((tournamentId: string) => {
    console.log('[App] Registering for tournament:', tournamentId);
    setUserTournaments(prev => {
      const updated = prev.map(t => {
        if (t.id === tournamentId && t.participants < t.maxParticipants) {
          return { ...t, participants: t.participants + 1 };
        }
        return t;
      });
      saveTournaments.mutate(updated);
      return updated;
    });
  }, [saveTournaments]);

  const sendFriendRequest = useCallback((playerId: string) => {
    console.log('[App] Sending friend request to:', playerId);
    setFriendRequests(prev => {
      if (prev.includes(playerId)) return prev;
      const updated = [...prev, playerId];
      saveFriends.mutate(updated);
      return updated;
    });
  }, [saveFriends]);

  const hasSentFriendRequest = useCallback((playerId: string) => {
    return friendRequests.includes(playerId);
  }, [friendRequests]);

  const refreshAll = useCallback(async () => {
    console.log('[App] Refreshing all data...');
    await queryClient.invalidateQueries({ queryKey: ['favorites'] });
    await queryClient.invalidateQueries({ queryKey: ['schedules'] });
    await queryClient.invalidateQueries({ queryKey: ['matches'] });
    await queryClient.invalidateQueries({ queryKey: ['tournaments-data'] });
    await queryClient.invalidateQueries({ queryKey: ['user-stats'] });
    await queryClient.invalidateQueries({ queryKey: ['friends'] });
  }, [queryClient]);

  return {
    favorites,
    toggleFavorite,
    isFavorite,
    userSchedules,
    addSchedule,
    removeSchedule,
    userMatches,
    updateMatchResult,
    addNewMatch,
    userTournaments,
    registerTournament,
    userStats,
    friendRequests,
    sendFriendRequest,
    hasSentFriendRequest,
    refreshAll,
    isLoading: favoritesQuery.isLoading || schedulesQuery.isLoading || matchesQuery.isLoading,
  };
});
