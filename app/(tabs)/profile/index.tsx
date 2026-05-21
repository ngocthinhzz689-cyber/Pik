import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  Settings,
  CalendarDays,
  TrendingUp,
  Target,
  Flame,
  Award,
  Clock,
  MapPin,
  Plus,
  LogOut,
  Zap,
  Trophy,
  Mail,
  Phone,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import Colors from '@/constants/colors';
import { useApp } from '@/providers/AppProvider';
import { useAuth } from '@/providers/AuthProvider';
import { API_BASE_URL, pickMeetApi, tokenStorage } from '@/services/api';

type ProfileTab = 'stats' | 'schedule';

export default function ProfileScreen() {
  const router = useRouter();
  const { userStats, userSchedules } = useApp();
  const { user, isDemoMode, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>('stats');
  const [refreshing, setRefreshing] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(
    user?.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
  );
  const progressAnim = useRef(new Animated.Value(0)).current;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    setRefreshing(false);
  }, []);

  const handleChangeAvatar = useCallback(async () => {
    if (!user) {
      Alert.alert('Thông báo', 'Bạn cần đăng nhập để cập nhật ảnh đại diện.');
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập', 'Ứng dụng cần quyền truy cập thư viện ảnh để chọn ảnh đại diện.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return;
    }

    const uri = result.assets[0].uri;

    try {
      const resp = await pickMeetApi.uploadAvatar(user.user_id, uri);
      const fullUrl = resp.avatarUrl.startsWith('http')
        ? resp.avatarUrl
        : `${API_BASE_URL}${resp.avatarUrl}`;

      setAvatarUrl(fullUrl);

      await tokenStorage.setUser({
        ...user,
        avatar_url: fullUrl,
      });

      Alert.alert('Thành công', 'Ảnh đại diện đã được cập nhật.');
    } catch (err: any) {
      console.error('[Profile] Upload avatar error:', err.message);
      Alert.alert('Lỗi', err.message || 'Không thể cập nhật ảnh đại diện, vui lòng thử lại.');
    }
  }, [user]);

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Đăng xuất',
      'Bạn có chắc muốn đăng xuất?',
      [
        { text: 'Hủy', style: 'cancel' as const },
        {
          text: 'Đăng xuất',
          style: 'destructive' as const,
          onPress: () => {
            console.log('[Profile] Logging out');
            logout();
          },
        },
      ],
    );
  }, [logout]);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: userStats.winRate / 100,
      duration: 1000,
      useNativeDriver: false,
    }).start();
  }, []);

  const getScheduleTypeColor = (type: string) => {
    switch (type) {
      case 'practice': return Colors.primary;
      case 'match': return Colors.secondary;
      case 'tournament': return Colors.accent;
      case 'lesson': return '#8B5CF6';
      default: return Colors.textTertiary;
    }
  };

  const getScheduleTypeLabel = (type: string) => {
    switch (type) {
      case 'practice': return 'Luyện tập';
      case 'match': return 'Trận đấu';
      case 'tournament': return 'Giải đấu';
      case 'lesson': return 'Học';
      default: return type;
    }
  };

  const sortedSchedules = useMemo(() => {
    return [...userSchedules].sort((a, b) => a.date.localeCompare(b.date));
  }, [userSchedules]);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <View style={styles.header}>
          <Text style={styles.title}>Hồ sơ</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.settingsBtn} onPress={() => router.push('/settings' as any)}>
              <Settings size={22} color={Colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} testID="logout-btn">
              <LogOut size={20} color={Colors.error} />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <Image
              source={{ uri: avatarUrl }}
              style={styles.profileAvatar}
            />
            <TouchableOpacity style={styles.changeAvatarBtn} onPress={handleChangeAvatar}>
              <Text style={styles.changeAvatarText}>Đổi ảnh</Text>
            </TouchableOpacity>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.full_name ?? 'Người chơi'}</Text>
              {isDemoMode && (
                <View style={styles.demoBadge}>
                  <Text style={styles.demoBadgeText}>Chế độ Demo</Text>
                </View>
              )}
              <View style={styles.profileBadges}>
                <View style={styles.levelBadge}>
                  <Zap size={12} color={Colors.primary} />
                  <Text style={styles.levelBadgeText}>Level {userStats.level}</Text>
                </View>
                <View style={styles.rankBadge}>
                  <Trophy size={12} color={Colors.accent} />
                  <Text style={styles.rankBadgeText}>Rank #{userStats.rank}</Text>
                </View>
              </View>
            </View>
          </View>
          {user?.email && (
            <View style={styles.contactRow}>
              <Mail size={13} color={Colors.textTertiary} />
              <Text style={styles.contactText}>{user.email}</Text>
            </View>
          )}
          {user?.phone && (
            <View style={styles.contactRow}>
              <Phone size={13} color={Colors.textTertiary} />
              <Text style={styles.contactText}>{user.phone}</Text>
            </View>
          )}
          <View style={styles.xpSection}>
            <View style={styles.xpHeader}>
              <Text style={styles.xpLabel}>Kinh nghiệm</Text>
              <Text style={styles.xpValue}>{userStats.xp}/{userStats.xpToNext} XP</Text>
            </View>
            <View style={styles.xpBarBg}>
              <Animated.View
                style={[
                  styles.xpBarFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', `${(userStats.xp / userStats.xpToNext) * 100}%`],
                    }),
                  },
                ]}
              />
            </View>
          </View>
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'stats' && styles.tabActive]}
            onPress={() => setActiveTab('stats')}
          >
            <TrendingUp size={16} color={activeTab === 'stats' ? Colors.primary : Colors.textTertiary} />
            <Text style={[styles.tabText, activeTab === 'stats' && styles.tabTextActive]}>
              Thống kê
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'schedule' && styles.tabActive]}
            onPress={() => setActiveTab('schedule')}
          >
            <CalendarDays size={16} color={activeTab === 'schedule' ? Colors.primary : Colors.textTertiary} />
            <Text style={[styles.tabText, activeTab === 'schedule' && styles.tabTextActive]}>
              Lịch chơi
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'stats' ? (
          <View style={styles.statsSection}>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <View style={[styles.statIconBg, { backgroundColor: '#E8F8F0' }]}>
                  <Target size={20} color={Colors.primary} />
                </View>
                <Text style={styles.statCardValue}>{userStats.totalMatches}</Text>
                <Text style={styles.statCardLabel}>Tổng trận</Text>
              </View>
              <View style={styles.statCard}>
                <View style={[styles.statIconBg, { backgroundColor: '#E8F8F0' }]}>
                  <TrendingUp size={20} color={Colors.success} />
                </View>
                <Text style={styles.statCardValue}>{userStats.winRate}%</Text>
                <Text style={styles.statCardLabel}>Tỷ lệ thắng</Text>
              </View>
              <View style={styles.statCard}>
                <View style={[styles.statIconBg, { backgroundColor: '#FFF3E8' }]}>
                  <Flame size={20} color={Colors.secondary} />
                </View>
                <Text style={styles.statCardValue}>{userStats.currentStreak}</Text>
                <Text style={styles.statCardLabel}>Streak</Text>
              </View>
              <View style={styles.statCard}>
                <View style={[styles.statIconBg, { backgroundColor: '#FFF8E1' }]}>
                  <Award size={20} color={Colors.accent} />
                </View>
                <Text style={styles.statCardValue}>{userStats.longestStreak}</Text>
                <Text style={styles.statCardLabel}>Kỷ lục streak</Text>
              </View>
            </View>

            <View style={styles.detailStats}>
              <View style={styles.detailStatRow}>
                <Text style={styles.detailStatLabel}>Trận thắng</Text>
                <Text style={[styles.detailStatValue, { color: Colors.success }]}>{userStats.wins}</Text>
              </View>
              <View style={styles.detailStatRow}>
                <Text style={styles.detailStatLabel}>Trận thua</Text>
                <Text style={[styles.detailStatValue, { color: Colors.error }]}>{userStats.losses}</Text>
              </View>
              <View style={styles.detailStatRow}>
                <Text style={styles.detailStatLabel}>Tổng điểm</Text>
                <Text style={styles.detailStatValue}>{userStats.totalPoints}</Text>
              </View>
              <View style={styles.detailStatRow}>
                <Text style={styles.detailStatLabel}>Điểm TB / game</Text>
                <Text style={styles.detailStatValue}>{userStats.averagePointsPerGame}</Text>
              </View>
            </View>

            <View style={styles.winLossBar}>
              <View style={[styles.winBar, { flex: userStats.wins }]}>
                <Text style={styles.winBarText}>{userStats.wins}W</Text>
              </View>
              <View style={[styles.lossBar, { flex: userStats.losses }]}>
                <Text style={styles.lossBarText}>{userStats.losses}L</Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.scheduleSection}>
            <TouchableOpacity
              style={styles.addScheduleBtn}
              onPress={() => router.push('/schedule-create' as any)}
              testID="add-schedule-btn"
            >
              <Plus size={20} color={Colors.primary} />
              <Text style={styles.addScheduleText}>Tạo lịch chơi mới</Text>
            </TouchableOpacity>

            {sortedSchedules.map(schedule => (
              <View key={schedule.id} style={styles.scheduleCard} testID={`schedule-${schedule.id}`}>
                <View style={[styles.scheduleTypeLine, { backgroundColor: getScheduleTypeColor(schedule.type) }]} />
                <View style={styles.scheduleContent}>
                  <View style={styles.scheduleHeader}>
                    <View style={[styles.scheduleTypeBadge, { backgroundColor: getScheduleTypeColor(schedule.type) + '20' }]}>
                      <Text style={[styles.scheduleTypeText, { color: getScheduleTypeColor(schedule.type) }]}>
                        {getScheduleTypeLabel(schedule.type)}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.scheduleTitle}>{schedule.title}</Text>
                  <View style={styles.scheduleMeta}>
                    <CalendarDays size={12} color={Colors.textTertiary} />
                    <Text style={styles.scheduleMetaText}>{schedule.date}</Text>
                    <Clock size={12} color={Colors.textTertiary} />
                    <Text style={styles.scheduleMetaText}>{schedule.time}</Text>
                  </View>
                  <View style={styles.scheduleMeta}>
                    <MapPin size={12} color={Colors.textTertiary} />
                    <Text style={styles.scheduleMetaText}>{schedule.court}</Text>
                  </View>
                  <View style={styles.schedulePlayers}>
                    {schedule.players.map((player: string, i: number) => (
                      <View key={i} style={styles.schedulePlayerChip}>
                        <Text style={styles.schedulePlayerText}>{player}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            ))}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.error + '12',
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoBadge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.warning + '20',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  demoBadgeText: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: Colors.warning,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  contactText: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  title: {
    fontSize: 26,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  profileCard: {
    marginHorizontal: 20,
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: 16,
  },
  profileTop: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  profileAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: Colors.primary,
  },
  changeAvatarBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  changeAvatarText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600' as const,
  },
  profileInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  profileLocation: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  profileBadges: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primaryLight + '20',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  levelBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  rankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accent + '30',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  rankBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: '#B8860B',
  },
  xpSection: {
    gap: 6,
  },
  xpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  xpLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  xpValue: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  xpBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.borderLight,
  },
  xpBarFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 16,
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
  statsSection: {
    paddingHorizontal: 20,
    gap: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statCard: {
    width: '48%' as any,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    flexGrow: 1,
    flexBasis: '45%',
  },
  statIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statCardValue: {
    fontSize: 22,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  statCardLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  detailStats: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 12,
  },
  detailStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailStatLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  detailStatValue: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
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
  winBarText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: '#fff',
  },
  lossBar: {
    backgroundColor: Colors.error,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lossBarText: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: '#fff',
  },
  scheduleSection: {
    paddingHorizontal: 20,
    gap: 12,
  },
  addScheduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryLight + '15',
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.primaryLight + '40',
    borderStyle: 'dashed',
    gap: 8,
  },
  addScheduleText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  scheduleCard: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  scheduleTypeLine: {
    width: 4,
  },
  scheduleContent: {
    flex: 1,
    padding: 14,
    gap: 6,
  },
  scheduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scheduleTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  scheduleTypeText: {
    fontSize: 10,
    fontWeight: '700' as const,
  },
  scheduleTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  scheduleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scheduleMetaText: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginRight: 10,
  },
  schedulePlayers: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  schedulePlayerChip: {
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  schedulePlayerText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
});
