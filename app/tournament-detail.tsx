import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, Stack } from 'expo-router';
import {
  CalendarDays,
  MapPin,
  Users,
  Trophy,
  Clock,
  Share2,
  CheckCircle,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import Colors from '@/constants/colors';
import { useApp } from '@/providers/AppProvider';

export default function TournamentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userTournaments, registerTournament } = useApp();
  const [registered, setRegistered] = useState(false);

  const tournament = userTournaments.find(t => t.id === id);

  if (!tournament) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Không tìm thấy' }} />
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Giải đấu không tồn tại</Text>
        </View>
      </View>
    );
  }

  const progress = (tournament.participants / tournament.maxParticipants) * 100;
  const isFull = tournament.participants >= tournament.maxParticipants;

  const getStatusColor = () => {
    switch (tournament.status) {
      case 'registration': return Colors.primary;
      case 'ongoing': return Colors.warning;
      case 'completed': return Colors.statusCompleted;
      default: return Colors.textTertiary;
    }
  };

  const getStatusLabel = () => {
    switch (tournament.status) {
      case 'registration': return 'Đang mở đăng ký';
      case 'ongoing': return 'Đang diễn ra';
      case 'completed': return 'Đã kết thúc';
      default: return tournament.status;
    }
  };

  const handleRegister = () => {
    if (isFull) {
      Alert.alert('Thông báo', 'Giải đấu đã đầy, không thể đăng ký');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    registerTournament(tournament.id);
    setRegistered(true);
    Alert.alert('Đăng ký thành công!', 'Bạn đã đăng ký tham gia giải đấu.');
  };

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const shareText = `🏓 ${tournament.name}\n📅 ${tournament.date}\n📍 ${tournament.location}\n🏆 Giải thưởng: ${tournament.prizePool}\n💰 Phí: ${tournament.entryFee}\n\nTham gia ngay trên PickMeet!`;

    try {
      await Clipboard.setStringAsync(shareText);
      Alert.alert('Đã sao chép', 'Nội dung chia sẻ đã được sao chép vào clipboard');
    } catch (error) {
      console.log('[Tournament] Share error:', error);
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: tournament.name }} />

      <ScrollView showsVerticalScrollIndicator={false}>
        <Image source={{ uri: tournament.image }} style={styles.heroImage} />

        <View style={styles.content}>
          <View style={styles.titleRow}>
            <View style={styles.titleSection}>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
                <Text style={styles.statusText}>{getStatusLabel()}</Text>
              </View>
              <Text style={styles.tournamentName}>{tournament.name}</Text>
            </View>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
              <Share2 size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <View style={[styles.infoIcon, { backgroundColor: '#E8F8F0' }]}>
                <CalendarDays size={18} color={Colors.primary} />
              </View>
              <Text style={styles.infoLabel}>Ngày thi đấu</Text>
              <Text style={styles.infoValue}>{tournament.date}</Text>
            </View>
            <View style={styles.infoItem}>
              <View style={[styles.infoIcon, { backgroundColor: '#FFF3E8' }]}>
                <MapPin size={18} color={Colors.secondary} />
              </View>
              <Text style={styles.infoLabel}>Địa điểm</Text>
              <Text style={styles.infoValue} numberOfLines={2}>{tournament.location}</Text>
            </View>
            <View style={styles.infoItem}>
              <View style={[styles.infoIcon, { backgroundColor: '#FFF8E1' }]}>
                <Trophy size={18} color={Colors.accent} />
              </View>
              <Text style={styles.infoLabel}>Giải thưởng</Text>
              <Text style={styles.infoValue}>{tournament.prizePool}</Text>
            </View>
            <View style={styles.infoItem}>
              <View style={[styles.infoIcon, { backgroundColor: '#F0E8FF' }]}>
                <Clock size={18} color="#8B5CF6" />
              </View>
              <Text style={styles.infoLabel}>Thể thức</Text>
              <Text style={styles.infoValue}>{tournament.type}</Text>
            </View>
          </View>

          <View style={styles.participantSection}>
            <View style={styles.participantHeader}>
              <Users size={18} color={Colors.textSecondary} />
              <Text style={styles.participantTitle}>Số người tham gia</Text>
            </View>
            <View style={styles.participantBarContainer}>
              <View style={styles.participantBarBg}>
                <View style={[styles.participantBarFill, { width: `${progress}%` }]} />
              </View>
              <Text style={styles.participantCount}>
                {tournament.participants}/{tournament.maxParticipants}
              </Text>
            </View>
            <Text style={styles.spotsLeft}>
              {tournament.maxParticipants - tournament.participants > 0
                ? `Còn ${tournament.maxParticipants - tournament.participants} chỗ trống`
                : 'Đã đầy'}
            </Text>
          </View>

          <View style={styles.feeSection}>
            <View style={styles.feeRow}>
              <Text style={styles.feeLabel}>Phí tham gia</Text>
              <Text style={styles.feeValue}>{tournament.entryFee}</Text>
            </View>
          </View>

          {tournament.status === 'registration' && (
            <TouchableOpacity
              style={[
                styles.registerBtn,
                (registered || isFull) && styles.registerBtnDisabled,
              ]}
              onPress={handleRegister}
              disabled={registered || isFull}
            >
              {registered ? (
                <View style={styles.registeredRow}>
                  <CheckCircle size={20} color="#fff" />
                  <Text style={styles.registerBtnText}>Đã đăng ký</Text>
                </View>
              ) : (
                <Text style={styles.registerBtnText}>
                  {isFull ? 'Đã đầy' : 'Đăng ký tham gia'}
                </Text>
              )}
            </TouchableOpacity>
          )}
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
  heroImage: {
    width: '100%',
    height: 200,
  },
  content: {
    padding: 20,
    gap: 20,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleSection: {
    flex: 1,
    gap: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: '#fff',
  },
  tournamentName: {
    fontSize: 22,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  shareBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoItem: {
    width: '48%' as any,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 6,
    flexGrow: 1,
    flexBasis: '45%',
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 11,
    color: Colors.textTertiary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  participantSection: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 10,
  },
  participantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  participantTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  participantBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  participantBarBg: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.borderLight,
  },
  participantBarFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  participantCount: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  spotsLeft: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  feeSection: {
    backgroundColor: Colors.primaryLight + '15',
    borderRadius: 14,
    padding: 16,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feeLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  feeValue: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: Colors.primary,
  },
  registerBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  registerBtnDisabled: {
    backgroundColor: Colors.statusCompleted,
  },
  registerBtnText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#fff',
  },
  registeredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});