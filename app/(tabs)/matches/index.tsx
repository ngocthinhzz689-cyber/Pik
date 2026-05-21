import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  Plus,
  MapPin,
  Clock,
  MessageCircle,
  UserMinus // Bổ sung icon Hủy
} from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/providers/AuthProvider';

type MatchFilter = 'all' | 'live' | 'upcoming' | 'completed';

export default function MatchesScreen() {
  const router = useRouter();
  const { user } = useAuth();

  // Dùng ID thật nếu có, nếu không lấy 6 làm mặc định test
  const currentUserId = user?.user_id || 6;

  const [matches, setMatches] = useState<any[]>([]);
  const [filter, setFilter] = useState<MatchFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const API_BASE_URL = 'http://localhost:65453';

  const fetchMyMatches = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/match/my-matches/${currentUserId}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setMatches(data);
      }
    } catch (e) {
      console.error("Lỗi lấy danh sách trận:", e);
    }
  };

  useEffect(() => {
    fetchMyMatches();
  }, [currentUserId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchMyMatches();
    setRefreshing(false);
  }, [currentUserId]);

  const handleLeaveMatch = (matchId: number) => {
    Alert.alert(
      "Hủy trận đấu",
      "Bạn có chắc chắn muốn hủy ghép kèo và rời khỏi trận này?",
      [
        { text: "Không", style: "cancel" },
        {
          text: "Hủy kèo",
          style: "destructive",
          onPress: async () => {
            try {
              const res = await fetch(`${API_BASE_URL}/api/match/${matchId}/leave`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(currentUserId)
              });
              if (res.ok) {
                fetchMyMatches(); // Cập nhật lại list sau khi rời
              } else {
                Alert.alert("Lỗi", "Không thể hủy kèo lúc này.");
              }
            } catch (e) {
              Alert.alert("Lỗi mạng");
            }
          }
        }
      ]
    );
  };

  const filteredMatches = matches.filter(m => {
    if (filter === 'all') return true;
    return m.status === filter;
  });

  const getStatusColor = useCallback((status: string) => {
    switch (status) {
      case 'live': return Colors.error;
      case 'upcoming': return Colors.warning;
      case 'completed': return Colors.statusCompleted;
      default: return Colors.primary;
    }
  }, []);

  const getStatusLabel = useCallback((status: string) => {
    switch (status) {
      case 'live': return 'Đang diễn ra';
      case 'upcoming': return 'Sắp tới';
      case 'completed': return 'Đã xong';
      case 'open': return 'Chờ phản hồi';
      default: return status;
    }
  }, []);

  const filters: { key: MatchFilter; label: string }[] = [
    { key: 'all', label: 'Tất cả' },
    { key: 'upcoming', label: 'Sắp tới' },
    { key: 'live', label: 'Đang diễn ra' },
    { key: 'completed', label: 'Đã xong' },
  ];

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <View style={styles.header}>
          <Text style={styles.title}>Trận đấu</Text>
          <TouchableOpacity
            style={styles.newMatchBtn}
            onPress={() => router.push('/match-scoring' as any)}
            testID="new-match-btn"
          >
            <Plus color="#fff" size={20} />
            <Text style={styles.newMatchText}>Trận mới</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {filters.map(f => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterBtn, filter === f.key && styles.filterBtnActive]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {filteredMatches.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🏓</Text>
            <Text style={styles.emptyTitle}>Chưa có đối thủ</Text>
            <Text style={styles.emptyText}>Bắt đầu tìm kiếm một người bạn chơi!</Text>
          </View>
        ) : (
          filteredMatches.map(match => (
            <TouchableOpacity
              key={match.matchId}
              style={styles.matchCard}
              onPress={() => router.push(`/match-scoring?id=${match.matchId}` as any)}
            >
              <View style={styles.matchHeader}>
                <View style={[styles.statusDot, { backgroundColor: getStatusColor(match.status) }]} />
                <Text style={[styles.statusLabel, { color: getStatusColor(match.status) }]}>
                  {getStatusLabel(match.status)}
                </Text>
                <Text style={styles.matchType}>Match #{match.matchId}</Text>
              </View>

              <View style={styles.matchBody}>
                {match.players && match.players.length > 0 ? (
                  <View style={styles.matchTeam}>
                    <View style={styles.matchAvatars}>
                      {match.players.map((p: any, i: number) => (
                        <Image
                          key={i}
                          source={{ uri: p.avatarUrl || 'https://via.placeholder.com/150' }}
                          style={[styles.matchAvatar, i > 0 && { marginLeft: -8 }]}
                        />
                      ))}
                    </View>
                    <Text style={styles.matchPlayerName}>
                      Cùng chơi với: {match.players.map((p: any) => p.fullName).join(', ')}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.matchTeam}>
                    <Text style={styles.matchPlayerName}>Đang chờ người tham gia...</Text>
                  </View>
                )}
              </View>

              <View style={styles.matchFooter}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={styles.matchMeta}>
                    <Clock size={12} color={Colors.textTertiary} />
                    <Text style={styles.matchMetaText}>{match.matchDate} • {match.time}</Text>
                  </View>
                  <View style={styles.matchMeta}>
                    <MapPin size={12} color={Colors.textTertiary} />
                    <Text style={styles.matchMetaText}>{match.courtName}</Text>
                  </View>
                </View>

                {/* Các nút hành động: Hủy và Chat */}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    style={[styles.chatButton, { backgroundColor: '#fee2e2' }]} // Màu đỏ nhạt
                    onPress={(e) => {
                      e.stopPropagation();
                      handleLeaveMatch(match.matchId);
                    }}
                  >
                    <UserMinus size={16} color="#ef4444" />
                    <Text style={[styles.chatButtonText, { color: '#ef4444' }]}>Hủy</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.chatButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      router.push(`/match-chat?id=${match.matchId}` as any);
                    }}
                  >
                    <MessageCircle size={16} color={Colors.primary} />
                    <Text style={styles.chatButtonText}>Chat</Text>
                  </TouchableOpacity>
                </View>

              </View>
            </TouchableOpacity>
          ))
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  newMatchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  newMatchText: {
    color: '#fff',
    fontWeight: '600' as const,
    fontSize: 14,
  },
  filterContainer: {
    paddingVertical: 8,
  },
  filterScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
  },
  filterBtnActive: {
    backgroundColor: Colors.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: '#fff',
  },
  scrollContent: {
    padding: 20,
    paddingTop: 8,
    gap: 12,
  },
  matchCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    flex: 1,
  },
  matchType: {
    fontSize: 12,
    color: Colors.textTertiary,
    fontWeight: '500' as const,
  },
  matchBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginBottom: 14,
  },
  matchTeam: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  matchAvatars: {
    flexDirection: 'row',
  },
  matchAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: Colors.card,
  },
  matchPlayerName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  matchFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 10,
  },
  matchMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  matchMetaText: {
    fontSize: 11,
    color: Colors.textTertiary,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 8,
  },
  chatButtonText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyIcon: {
    fontSize: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
});