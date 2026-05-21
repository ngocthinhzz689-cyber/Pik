import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Trophy,
  CalendarDays,
  MapPin,
  Users,
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { rankings } from '@/mocks/players';
import { useApp } from '@/providers/AppProvider';

type Tab = 'rankings' | 'tournaments';

export default function RankingsScreen() {
  const router = useRouter();
  const { userTournaments, refreshAll } = useApp();
  const [activeTab, setActiveTab] = useState<Tab>('rankings');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  }, [refreshAll]);

  const getTournamentStatusColor = (status: string) => {
    switch (status) {
      case 'registration': return Colors.primary;
      case 'ongoing': return Colors.warning;
      case 'completed': return Colors.statusCompleted;
      default: return Colors.textTertiary;
    }
  };

  const getTournamentStatusLabel = (status: string) => {
    switch (status) {
      case 'registration': return 'Đăng ký';
      case 'ongoing': return 'Đang diễn ra';
      case 'completed': return 'Đã kết thúc';
      default: return status;
    }
  };

  const top3 = rankings.slice(0, 3);
  const rest = rankings.slice(3);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <View style={styles.header}>
          <Text style={styles.title}>Xếp hạng & Giải đấu</Text>
        </View>
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'rankings' && styles.tabActive]}
            onPress={() => setActiveTab('rankings')}
          >
            <Trophy size={16} color={activeTab === 'rankings' ? Colors.primary : Colors.textTertiary} />
            <Text style={[styles.tabText, activeTab === 'rankings' && styles.tabTextActive]}>
              Bảng xếp hạng
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'tournaments' && styles.tabActive]}
            onPress={() => setActiveTab('tournaments')}
          >
            <CalendarDays size={16} color={activeTab === 'tournaments' ? Colors.primary : Colors.textTertiary} />
            <Text style={[styles.tabText, activeTab === 'tournaments' && styles.tabTextActive]}>
              Giải đấu
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {activeTab === 'rankings' ? (
          <>
            <View style={styles.podium}>
              {[top3[1], top3[0], top3[2]].map((player, index) => {
                if (!player) return null;
                const isFirst = index === 1;
                const medalColors = [Colors.silver, Colors.gold, Colors.bronze];
                return (
                  <TouchableOpacity
                    key={player.id}
                    style={[styles.podiumItem, isFirst && styles.podiumFirst]}
                    onPress={() => router.push(`/player-detail?id=${player.id}` as any)}
                  >
                    <View style={[styles.podiumMedal, { backgroundColor: medalColors[index] }]}>
                      <Text style={styles.podiumRank}>{player.rank}</Text>
                    </View>
                    <Image source={{ uri: player.avatar }} style={[styles.podiumAvatar, isFirst && styles.podiumAvatarFirst]} />
                    <Text style={styles.podiumName} numberOfLines={1}>{player.name}</Text>
                    <Text style={styles.podiumRating}>{player.rating}</Text>
                    <Text style={styles.podiumRecord}>{player.wins}W - {player.losses}L</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {rest.map(player => (
              <TouchableOpacity
                key={player.id}
                style={styles.rankCard}
                onPress={() => router.push(`/player-detail?id=${player.id}` as any)}
                testID={`rank-${player.id}`}
              >
                <Text style={styles.rankNumber}>{player.rank}</Text>
                <Image source={{ uri: player.avatar }} style={styles.rankAvatar} />
                <View style={styles.rankInfo}>
                  <Text style={styles.rankName}>{player.name}</Text>
                  <Text style={styles.rankRecord}>{player.wins}W - {player.losses}L</Text>
                </View>
                <Text style={styles.rankRating}>{player.rating}</Text>
                <View style={styles.trendContainer}>
                  {player.trend === 'up' && (
                    <View style={styles.trendUp}>
                      <TrendingUp size={14} color={Colors.success} />
                      <Text style={styles.trendUpText}>+{player.trendValue}</Text>
                    </View>
                  )}
                  {player.trend === 'down' && (
                    <View style={styles.trendDown}>
                      <TrendingDown size={14} color={Colors.error} />
                      <Text style={styles.trendDownText}>-{player.trendValue}</Text>
                    </View>
                  )}
                  {player.trend === 'stable' && (
                    <Minus size={14} color={Colors.textTertiary} />
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </>
        ) : (
          <>
            {userTournaments.map(tournament => (
              <TouchableOpacity
                key={tournament.id}
                style={styles.tournamentCard}
                onPress={() => router.push(`/tournament-detail?id=${tournament.id}` as any)}
                testID={`tournament-${tournament.id}`}
              >
                <Image source={{ uri: tournament.image }} style={styles.tournamentImage} />
                <View style={styles.tournamentOverlay}>
                  <View style={[styles.tournamentStatus, { backgroundColor: getTournamentStatusColor(tournament.status) }]}>
                    <Text style={styles.tournamentStatusText}>{getTournamentStatusLabel(tournament.status)}</Text>
                  </View>
                </View>
                <View style={styles.tournamentContent}>
                  <Text style={styles.tournamentName}>{tournament.name}</Text>
                  <View style={styles.tournamentDetails}>
                    <View style={styles.tournamentDetail}>
                      <CalendarDays size={13} color={Colors.textSecondary} />
                      <Text style={styles.tournamentDetailText}>{tournament.date}</Text>
                    </View>
                    <View style={styles.tournamentDetail}>
                      <MapPin size={13} color={Colors.textSecondary} />
                      <Text style={styles.tournamentDetailText} numberOfLines={1}>{tournament.location}</Text>
                    </View>
                    <View style={styles.tournamentDetail}>
                      <Users size={13} color={Colors.textSecondary} />
                      <Text style={styles.tournamentDetailText}>
                        {tournament.participants}/{tournament.maxParticipants} người
                      </Text>
                    </View>
                  </View>
                  <View style={styles.tournamentBottom}>
                    <View style={styles.tournamentPrize}>
                      <Trophy size={14} color={Colors.accent} />
                      <Text style={styles.prizeText}>{tournament.prizePool}</Text>
                    </View>
                    <View style={styles.tournamentFee}>
                      <Text style={styles.feeLabel}>Phí: </Text>
                      <Text style={styles.feeText}>{tournament.entryFee}</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  safeTop: {
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surfaceAlt,
    gap: 6,
  },
  tabActive: {
    backgroundColor: Colors.primaryLight + '20',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textTertiary,
  },
  tabTextActive: {
    color: Colors.primary,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 4,
  },
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 12,
  },
  podiumItem: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  podiumFirst: {
    marginBottom: 16,
  },
  podiumMedal: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  podiumRank: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: '#fff',
  },
  podiumAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: Colors.cardBorder,
  },
  podiumAvatarFirst: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderColor: Colors.gold,
  },
  podiumName: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: Colors.text,
    textAlign: 'center',
  },
  podiumRating: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: Colors.primary,
  },
  podiumRecord: {
    fontSize: 11,
    color: Colors.textTertiary,
  },
  rankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  rankNumber: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: Colors.textSecondary,
    width: 28,
    textAlign: 'center',
  },
  rankAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginLeft: 8,
  },
  rankInfo: {
    flex: 1,
    marginLeft: 12,
  },
  rankName: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  rankRecord: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  rankRating: {
    fontSize: 16,
    fontWeight: '800' as const,
    color: Colors.primary,
    marginRight: 12,
  },
  trendContainer: {
    width: 40,
    alignItems: 'center',
  },
  trendUp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  trendUpText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.success,
  },
  trendDown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  trendDownText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.error,
  },
  tournamentCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  tournamentImage: {
    width: '100%',
    height: 140,
  },
  tournamentOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  tournamentStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tournamentStatusText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: '#fff',
  },
  tournamentContent: {
    padding: 16,
    gap: 8,
  },
  tournamentName: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  tournamentDetails: {
    gap: 4,
  },
  tournamentDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tournamentDetailText: {
    fontSize: 13,
    color: Colors.textSecondary,
    flex: 1,
  },
  tournamentBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 10,
    marginTop: 4,
  },
  tournamentPrize: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  prizeText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  tournamentFee: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feeLabel: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  feeText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
});
