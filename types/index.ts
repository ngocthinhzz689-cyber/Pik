export interface Court {
  id: string;
  name: string;
  address: string;
  distance: string;
  rating: number;
  reviewCount: number;
  courts: number;
  image: string;
  isOpen: boolean;
  pricePerHour: string;
  amenities: string[];
  latitude: number;
  longitude: number;
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  level: string;
  rating: number;
  wins: number;
  losses: number;
  location: string;
  isOnline: boolean;
  bio: string;
  preferredTime: string;
}

export interface Match {
  id: string;
  date: string;
  time: string;
  court: string;
  type: 'singles' | 'doubles';
  status: 'upcoming' | 'live' | 'completed';
  team1: MatchTeam;
  team2: MatchTeam;
  scores: GameScore[];
}

export interface MatchTeam {
  players: string[];
  avatars: string[];
}

export interface GameScore {
  team1: number;
  team2: number;
}

export interface Tournament {
  id: string;
  name: string;
  date: string;
  location: string;
  image: string;
  participants: number;
  maxParticipants: number;
  prizePool: string;
  status: 'registration' | 'ongoing' | 'completed';
  type: string;
  entryFee: string;
}

export interface Schedule {
  id: string;
  title: string;
  date: string;
  time: string;
  court: string;
  players: string[];
  type: 'practice' | 'match' | 'tournament' | 'lesson';
}

export interface UserStats {
  totalMatches: number;
  wins: number;
  losses: number;
  winRate: number;
  currentStreak: number;
  longestStreak: number;
  totalPoints: number;
  averagePointsPerGame: number;
  rank: number;
  level: string;
  xp: number;
  xpToNext: number;
}

export interface RankingPlayer {
  id: string;
  rank: number;
  name: string;
  avatar: string;
  rating: number;
  wins: number;
  losses: number;
  trend: 'up' | 'down' | 'stable';
  trendValue: number;
}