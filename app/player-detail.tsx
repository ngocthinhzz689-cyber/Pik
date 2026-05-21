import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, Stack } from 'expo-router';
import {
  MapPin,
  Clock,
  MessageCircle,
  UserPlus,
  UserCheck,
  Trophy,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { players } from '@/mocks/players';
import { useApp } from '@/providers/AppProvider';

export default function PlayerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sendFriendRequest, hasSentFriendRequest } = useApp();

  const player = players.find(p => p.id === id);

  if (!player) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Không tìm thấy' }} />
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Người chơi không tồn tại</Text>
        </View>
      </View>
    );
  }

  const winRate = player.wins + player.losses > 0
    ? ((player.wins / (player.wins + player.losses)) * 100).toFixed(1)
    : '0';

  const alreadySent = hasSentFriendRequest(player.id);

  const handleFriendRequest = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (alreadySent) {
      Alert.alert('Thông báo', 'Bạn đã gửi lời mời kết bạn rồi');
      return;
    }
    sendFriendRequest(player.id);
    Alert.alert('Thành công', `Đã gửi lời mời kết bạn đến ${player.name}`);
  }, [alreadySent, sendFriendRequest, player]);

  const handleMessage = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert('Nhắn tin', `Bắt đầu cuộc trò chuyện với ${player.name}`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'OK', onPress: () => console.log('[PlayerDetail] Starting chat with', player.name) },
    ]);
  }, [player]);

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: player.name }} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarSection}>
            <Image source={{ uri: player.avatar }} style={styles.avatar} />
            {player.isOnline && <View style={styles.onlineDot} />}
          </View>
          <Text style={styles.playerName}>{player.name}</Text>
          <View style={styles.badges}>
            <View style={styles.levelBadge}>
              <Zap size={14} color={Colors.primary} />
              <Text style={styles.levelText}>Level {player.level}</Text>
            </View>
            <View style={styles.ratingBadge}>
              <Trophy size={14} color={Colors.accent} />
              <Text style={styles.ratingText}>Rating {player.rating}</Text>
            </View>
          </View>
          <Text style={styles.bio}>{player.bio}</Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <MapPin size={14} color={Colors.textTertiary} />
              <Text style={styles.metaText}>{player.location}</Text>
            </View>
            <View style={styles.metaItem}>
              <Clock size={14} color={Colors.textTertiary} />
              <Text style={styles.metaText}>{player.preferredTime}</Text>
            </View>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Target size={20} color={Colors.primary} />
            <Text style={styles.statValue}>{player.wins + player.losses}</Text>
            <Text style={styles.statLabel}>Tổng trận</Text>
          </View>
          <View style={styles.statCard}>
            <TrendingUp size={20} color={Colors.success} />
            <Text style={styles.statValue}>{winRate}%</Text>
            <Text style={styles.statLabel}>Tỷ lệ thắng</Text>
          </View>
          <View style={styles.statCard}>
            <Trophy size={20} color={Colors.accent} />
            <Text style={styles.statValue}>{player.wins}</Text>
            <Text style={styles.statLabel}>Trận thắng</Text>
          </View>
        </View>

        <View style={styles.winLossBar}>
          <View style={[styles.winBar, { flex: player.wins }]}>
            <Text style={styles.barText}>{player.wins}W</Text>
          </View>
          <View style={[styles.lossBar, { flex: player.losses || 1 }]}>
            <Text style={styles.barText}>{player.losses}L</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.messageBtn}
            onPress={handleMessage}
          >
            <MessageCircle size={20} color="#fff" />
            <Text style={styles.messageBtnText}>Nhắn tin</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.addFriendBtn, alreadySent && styles.friendSentBtn]}
            onPress={handleFriendRequest}
          >
            {alreadySent ? (
              <>
                <UserCheck size={20} color={Colors.success} />
                <Text style={[styles.addFriendBtnText, { color: Colors.success }]}>Đã gửi</Text>
              </>
            ) : (
              <>
                <UserPlus size={20} color={Colors.primary} />
                <Text style={styles.addFriendBtnText}>Kết bạn</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  scrollContent: {
    padding: 20,
    gap: 20,
  },
  profileHeader: {
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 10,
  },
  avatarSection: {
    position: 'relative',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: Colors.primary,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.success,
    borderWidth: 3,
    borderColor: Colors.card,
  },
  playerName: {
    fontSize: 24,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  badges: {
    flexDirection: 'row',
    gap: 10,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight + '20',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  levelText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accent + '30',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: '#B8860B',
  },
  bio: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 13,
    color: Colors.textTertiary,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  winLossBar: {
    flexDirection: 'row',
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
  },
  winBar: {
    backgroundColor: Colors.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lossBar: {
    backgroundColor: Colors.error,
    justifyContent: 'center',
    alignItems: 'center',
  },
  barText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: '#fff',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  messageBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  messageBtnText: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: '#fff',
  },
  addFriendBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryLight + '15',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  friendSentBtn: {
    backgroundColor: Colors.success + '15',
  },
  addFriendBtnText: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
});