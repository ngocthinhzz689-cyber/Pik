import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  Search,
  MessageCircle,
  MapPin,
  Clock,
  ChevronRight,
  UserPlus,
  UserCheck,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { players } from '@/mocks/players';
import { useApp } from '@/providers/AppProvider';

type LevelFilter = 'all' | '3.0' | '3.5' | '4.0' | '4.5' | '5.0';

export default function CommunityScreen() {
  const router = useRouter();
  const { sendFriendRequest, hasSentFriendRequest, refreshAll } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [refreshing, setRefreshing] = useState(false);

  const filteredPlayers = players.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.location.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLevel = levelFilter === 'all' || p.level === levelFilter;
    return matchesSearch && matchesLevel;
  });

  const onlinePlayers = filteredPlayers.filter(p => p.isOnline);
  const offlinePlayers = filteredPlayers.filter(p => !p.isOnline);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  }, [refreshAll]);

  const handleSendFriendRequest = useCallback((playerId: string, playerName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (hasSentFriendRequest(playerId)) {
      Alert.alert('Thông báo', 'Bạn đã gửi lời mời kết bạn rồi');
      return;
    }
    sendFriendRequest(playerId);
    Alert.alert('Thành công', `Đã gửi lời mời kết bạn đến ${playerName}`);
  }, [sendFriendRequest, hasSentFriendRequest]);

  const handleMessage = useCallback((playerName: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Nhắn tin', `Bắt đầu cuộc trò chuyện với ${playerName}`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'OK', onPress: () => console.log('[Community] Starting chat with', playerName) },
    ]);
  }, []);

  const levels: { key: LevelFilter; label: string }[] = [
    { key: 'all', label: 'Tất cả' },
    { key: '3.0', label: '3.0' },
    { key: '3.5', label: '3.5' },
    { key: '4.0', label: '4.0' },
    { key: '4.5', label: '4.5' },
    { key: '5.0', label: '5.0' },
  ];

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <View style={styles.header}>
          <Text style={styles.title}>Cộng đồng</Text>
          <Text style={styles.subtitle}>{players.length} người chơi</Text>
        </View>
      </SafeAreaView>

      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Search size={18} color={Colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm người chơi..."
            placeholderTextColor={Colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {levels.map(l => (
            <TouchableOpacity
              key={l.key}
              style={[styles.filterBtn, levelFilter === l.key && styles.filterBtnActive]}
              onPress={() => setLevelFilter(l.key)}
            >
              <Text style={[styles.filterText, levelFilter === l.key && styles.filterTextActive]}>
                Level {l.label}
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
        {onlinePlayers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.onlineIndicator}>
                <View style={styles.greenDot} />
                <Text style={styles.sectionTitle}>Đang trực tuyến ({onlinePlayers.length})</Text>
              </View>
            </View>
            {onlinePlayers.map(player => (
              <TouchableOpacity
                key={player.id}
                style={styles.playerCard}
                onPress={() => router.push(`/player-detail?id=${player.id}` as any)}
                testID={`player-${player.id}`}
              >
                <View style={styles.playerAvatarContainer}>
                  <Image source={{ uri: player.avatar }} style={styles.playerAvatar} />
                  <View style={styles.playerOnlineDot} />
                </View>
                <View style={styles.playerInfo}>
                  <View style={styles.playerNameRow}>
                    <Text style={styles.playerName}>{player.name}</Text>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelText}>{player.level}</Text>
                    </View>
                  </View>
                  <Text style={styles.playerBio} numberOfLines={1}>{player.bio}</Text>
                  <View style={styles.playerMeta}>
                    <MapPin size={11} color={Colors.textTertiary} />
                    <Text style={styles.playerMetaText}>{player.location}</Text>
                    <Clock size={11} color={Colors.textTertiary} />
                    <Text style={styles.playerMetaText}>{player.preferredTime}</Text>
                  </View>
                  <View style={styles.playerStats}>
                    <Text style={styles.playerWins}>{player.wins}W</Text>
                    <Text style={styles.playerLosses}>{player.losses}L</Text>
                    <Text style={styles.playerRating}>Rating: {player.rating}</Text>
                  </View>
                </View>
                <View style={styles.actionBtns}>
                  <TouchableOpacity
                    style={styles.chatBtn}
                    onPress={() => handleMessage(player.name)}
                  >
                    <MessageCircle size={16} color={Colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.addFriendBtnSmall,
                      hasSentFriendRequest(player.id) && styles.friendRequestSent,
                    ]}
                    onPress={() => handleSendFriendRequest(player.id, player.name)}
                  >
                    {hasSentFriendRequest(player.id) ? (
                      <UserCheck size={14} color={Colors.success} />
                    ) : (
                      <UserPlus size={14} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {offlinePlayers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Người chơi khác ({offlinePlayers.length})</Text>
            </View>
            {offlinePlayers.map(player => (
              <TouchableOpacity
                key={player.id}
                style={[styles.playerCard, styles.offlineCard]}
                onPress={() => router.push(`/player-detail?id=${player.id}` as any)}
                testID={`player-${player.id}`}
              >
                <View style={styles.playerAvatarContainer}>
                  <Image source={{ uri: player.avatar }} style={[styles.playerAvatar, styles.offlineAvatar]} />
                </View>
                <View style={styles.playerInfo}>
                  <View style={styles.playerNameRow}>
                    <Text style={styles.playerName}>{player.name}</Text>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelText}>{player.level}</Text>
                    </View>
                  </View>
                  <Text style={styles.playerBio} numberOfLines={1}>{player.bio}</Text>
                  <View style={styles.playerMeta}>
                    <MapPin size={11} color={Colors.textTertiary} />
                    <Text style={styles.playerMetaText}>{player.location}</Text>
                    <Clock size={11} color={Colors.textTertiary} />
                    <Text style={styles.playerMetaText}>{player.preferredTime}</Text>
                  </View>
                </View>
                <ChevronRight size={18} color={Colors.textTertiary} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {filteredPlayers.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={styles.emptyTitle}>Không tìm thấy</Text>
            <Text style={styles.emptyText}>Thử thay đổi bộ lọc hoặc từ khóa</Text>
          </View>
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
    paddingVertical: 12,
  },
  title: {
    fontSize: 26,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
  },
  filterContainer: {
    paddingVertical: 8,
  },
  filterScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: Colors.surfaceAlt,
  },
  filterBtnActive: {
    backgroundColor: Colors.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: '#fff',
  },
  scrollContent: {
    padding: 20,
    paddingTop: 8,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  offlineCard: {
    opacity: 0.85,
  },
  playerAvatarContainer: {
    position: 'relative',
  },
  playerAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  offlineAvatar: {
    opacity: 0.7,
  },
  playerOnlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: Colors.card,
  },
  playerInfo: {
    flex: 1,
    marginLeft: 12,
    gap: 3,
  },
  playerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playerName: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  levelBadge: {
    backgroundColor: Colors.primaryLight + '20',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  levelText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  playerBio: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  playerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  playerMetaText: {
    fontSize: 11,
    color: Colors.textTertiary,
    marginRight: 8,
  },
  playerStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  playerWins: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.success,
  },
  playerLosses: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.error,
  },
  playerRating: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  actionBtns: {
    gap: 6,
    alignItems: 'center',
  },
  chatBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFriendBtnSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendRequestSent: {
    backgroundColor: Colors.success + '15',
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
