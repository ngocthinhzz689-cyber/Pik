import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  RefreshControl,
  TextInput,
  Modal,
  Platform,
  ActivityIndicator,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  MapPin,
  Star,
  ChevronRight,
  Zap,
  CalendarDays,
  Search,
  Heart,
  Clock,
  X,
  User as UserIcon,
  Crosshair,
  Mail // Thêm icon Mail cho hộp thư
} from 'lucide-react-native';
import * as Location from 'expo-location';
import * as signalR from '@microsoft/signalr'; // THÊM THƯ VIỆN SIGNALR
import Colors from '@/constants/colors';
import { courts } from '@/mocks/courts';
import { useApp } from '@/providers/AppProvider';
import { useAuth } from '@/providers/AuthProvider';

export default function HomeScreen() {
  const router = useRouter();
  const { isFavorite, toggleFavorite, userStats, userMatches, userTournaments, refreshAll, isLoading } = useApp();
  const { user } = useAuth();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const [refreshing, setRefreshing] = useState(false);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // ================= STATE CHO CHỨC NĂNG MATCHMAKING =================
  const [matchModalVisible, setMatchModalVisible] = useState(false);
  const [resultsModalVisible, setResultsModalVisible] = useState(false);
  const [isMatching, setIsMatching] = useState(false);
  const [matchedPlayers, setMatchedPlayers] = useState<any[]>([]);

  // Bộ lọc ghép kèo
  const [filterGender, setFilterGender] = useState('');
  const [filterAge, setFilterAge] = useState('');
  const [filterLevel, setFilterLevel] = useState('');

  const ageRanges = ['15-20', '21-25', '26-30', '31-35', '36-40', '41-45', '46-50', '50+'];
  const levels = ['2.0', '2.5', '3.0', '3.5', '4.0', '4.5', '5.0'];

  // ================= STATE CHO HỘP THƯ & LỜI MỜI =================
  const [invitesModalVisible, setInvitesModalVisible] = useState(false);
  const [pendingInvites, setPendingInvites] = useState<any[]>([]);

  const currentUserId = user?.user_id || 6; // Lấy ID đang đăng nhập (hoặc fallback)

  // ================= 1. SIGNALR: LẮNG NGHE SỰ KIỆN TẠO TRẬN =================
  useEffect(() => {
    if (!currentUserId) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl("http://localhost:65453/matchHub") // Đảm bảo đúng port Backend của bạn
      .withAutomaticReconnect()
      .build();

    connection.start()
      .then(() => {
        // Tham gia nhóm của chính mình để nhận thông báo
        connection.invoke("JoinUserGroup", currentUserId);

        // Lắng nghe thông báo khi có người "Chấp nhận" lời mời
        connection.on("MatchAccepted", (matchId: number, message: string) => {
          Alert.alert("🔥 CÓ KÈO MỚI!", message, [
            { text: "Vào phòng Chat ngay", onPress: () => router.push(`/match-chat?id=${matchId}` as any) }
          ]);
        });
      })
      .catch((err: any) => console.log("Lỗi kết nối SignalR:", err));

    return () => {
      connection.stop();
    };
  }, [currentUserId]);

  useEffect(() => {
    // Chỉ kích hoạt hiệu ứng mờ (fade in) sau khi dữ liệu đã tải xong (hết Loading)
    if (!isLoading && userStats) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isLoading, userStats]); // Lắng nghe sự thay đổi của trạng thái tải

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  }, [refreshAll]);

  // ================= 2. HÀM XỬ LÝ LẤY LỜI MỜI VÀ CHẤP NHẬN =================
  const fetchPendingInvites = async () => {
    try {
      const res = await fetch(`http://localhost:65453/api/Match/pending-invites?userId=${currentUserId}`);
      const data = await res.json();
      if (data.success) {
        setPendingInvites(data.data);
        setInvitesModalVisible(true);
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Lỗi', 'Không thể tải danh sách lời mời.');
    }
  };

  const acceptInvite = async (senderId: number) => {
    try {
      const res = await fetch(`http://localhost:65453/api/Match/swipe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromUserId: currentUserId, toUserId: senderId, action: 'like' })
      });
      const data = await res.json();

      if (data.success && data.isMatch) {
        setInvitesModalVisible(false); // Đóng Modal lời mời
        Alert.alert('Thành công', 'Đã tạo phòng. Chuyển đến khung chat...', [
          // Bản thân người ấn "Chấp nhận" cũng bay vào phòng chat
          { text: "OK", onPress: () => router.push(`/match-chat?id=${data.matchId}` as any) }
        ]);
      } else {
        Alert.alert('Thông báo', data.message);
      }
    } catch (e) {
      console.error(e);
      Alert.alert('Lỗi', 'Có lỗi xảy ra khi chấp nhận lời mời.');
    }
  };

  // ================= 3. HÀM TÌM TRẬN & GỬI LỜI MỜI GỐC =================
  const handleStartMatch = async () => {
    try {
      setIsMatching(true);

      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Lỗi', 'Cần quyền truy cập vị trí để tìm người chơi gần bạn!');
        setIsMatching(false);
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      const lat = location.coords.latitude;
      const lng = location.coords.longitude;

      await fetch(`http://localhost:65453/api/User/${currentUserId}/location`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude: lat, longitude: lng })
      });

      let minAge = null, maxAge = null;
      if (filterAge) {
        if (filterAge === '50+') {
          minAge = 50;
        } else {
          const parts = filterAge.split('-');
          minAge = parseInt(parts[0]);
          maxAge = parseInt(parts[1]);
        }
      }

      const matchFilter = {
        preferredGender: filterGender || null,
        preferredLevel: filterLevel || null,
        minAge: minAge,
        maxAge: maxAge
      };

      const response = await fetch(`http://localhost:65453/api/Match/find-nearby?currentUserId=${currentUserId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(matchFilter)
      });

      const result = await response.json();

      if (result.success) {
        setMatchedPlayers(result.data);
        setMatchModalVisible(false);
        setResultsModalVisible(true);
      } else {
        Alert.alert('Lỗi tìm kiếm', result.message || 'Có lỗi xảy ra');
      }

    } catch (error) {
      console.error(error);
      Alert.alert('Lỗi mạng', 'Không thể kết nối đến máy chủ API.');
    } finally {
      setIsMatching(false);
    }
  };

  const handleInvite = async (targetUser: any) => {
    try {
      const response = await fetch(`http://localhost:65453/api/Match/swipe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromUserId: currentUserId,
          toUserId: targetUser.userId,
          action: 'like'
        })
      });

      const data = await response.json();

      if (data.success) {
        if (data.isMatch) {
          Alert.alert('🎉 Tuyệt vời!', data.message, [
            { text: "OK", onPress: () => router.push(`/match-chat?id=${data.matchId}` as any) }
          ]);
        } else {
          Alert.alert('Thành công', data.message);
        }
      } else {
        Alert.alert('Lỗi', data.message);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Lỗi', 'Không thể gửi lời mời lúc này.');
    }
  };

  const liveMatches = useMemo(() => userMatches.filter(m => m.status === 'live'), [userMatches]);
  const upcomingTournaments = useMemo(() => userTournaments.filter(t => t.status === 'registration'), [userTournaments]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return { courts: [], tournaments: [] };
    const q = searchQuery.toLowerCase();
    return {
      courts: courts.filter(c => c.name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q)),
      tournaments: userTournaments.filter(t => t.name.toLowerCase().includes(q) || t.location.toLowerCase().includes(q)),
    };
  }, [searchQuery, userTournaments]);

  const displayName = user?.full_name?.split(' ').pop() ?? 'Bạn';
  if (isLoading || !userStats) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={{ marginTop: 10, color: Colors.textSecondary }}>Đang tải dữ liệu...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
          <View>
            <Text style={styles.greeting}>Xin chào!</Text>
            <Text style={styles.userName}>{displayName}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.searchBtn} onPress={() => setSearchVisible(true)}>
              <Search color={Colors.text} size={20} />
            </TouchableOpacity>
            {/* THÊM NÚT HỘP THƯ Ở ĐÂY */}
            <TouchableOpacity style={styles.searchBtn} onPress={fetchPendingInvites}>
              <Mail color={Colors.text} size={20} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatarContainer} onPress={() => router.push('/profile' as any)}>
              <Image
                source={{ uri: user?.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200' }}
                style={styles.avatar}
              />
              <View style={styles.onlineDot} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </SafeAreaView>

      {/* ================= MODAL LỜI MỜI GHÉP TRẬN ĐANG CHỜ ================= */}
      <Modal visible={invitesModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { height: '70%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Lời mời chờ ghép ({pendingInvites.length})</Text>
              <TouchableOpacity onPress={() => setInvitesModalVisible(false)}>
                <X size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {pendingInvites.length === 0 ? (
              <View style={styles.searchEmpty}>
                <Mail size={48} color={Colors.borderLight} />
                <Text style={styles.searchEmptyText}>Hiện không có lời mời nào</Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {pendingInvites.map((p) => (
                  <View key={p.userId} style={styles.playerCard}>
                    <Image source={{ uri: p.avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200' }} style={styles.playerAvatar} />
                    <View style={styles.playerInfo}>
                      <Text style={styles.playerName}>{p.fullName}</Text>
                      <Text style={styles.playerMeta}>Level: <Text style={{ fontWeight: 'bold', color: Colors.primary }}>{p.level}</Text></Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.inviteButton, { backgroundColor: Colors.primary }]}
                      onPress={() => acceptInvite(p.userId)}
                    >
                      <Text style={[styles.inviteButtonText, { color: '#fff' }]}>Chấp nhận</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* ================= MODAL THIẾT LẬP TÌM TRẬN ================= */}
      <Modal visible={matchModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ghép Trận Quanh Đây</Text>
              <TouchableOpacity onPress={() => setMatchModalVisible(false)}>
                <X size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.filterLabel}>Giới tính đối thủ</Text>
              <View style={styles.filterRow}>
                {['Tất cả', 'Male', 'Female'].map((gender) => {
                  const label = gender === 'Male' ? 'Nam' : gender === 'Female' ? 'Nữ' : 'Tất cả';
                  const val = gender === 'Tất cả' ? '' : gender;
                  return (
                    <TouchableOpacity
                      key={gender}
                      style={[styles.filterPill, filterGender === val && styles.filterPillActive]}
                      onPress={() => setFilterGender(val)}
                    >
                      <Text style={[styles.filterPillText, filterGender === val && styles.filterPillTextActive]}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.filterLabel}>Khoảng tuổi</Text>
              <View style={styles.filterGrid}>
                {ageRanges.map((age) => (
                  <TouchableOpacity
                    key={age}
                    style={[styles.filterPill, filterAge === age && styles.filterPillActive, { width: '22%', marginBottom: 10 }]}
                    onPress={() => setFilterAge(filterAge === age ? '' : age)}
                  >
                    <Text style={[styles.filterPillText, filterAge === age && styles.filterPillTextActive]}>{age}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.filterLabel}>Trình độ (Level)</Text>
              <View style={styles.filterGrid}>
                {levels.map((lvl) => (
                  <TouchableOpacity
                    key={lvl}
                    style={[styles.filterPill, filterLevel === lvl && styles.filterPillActive, { width: '22%', marginBottom: 10 }]}
                    onPress={() => setFilterLevel(filterLevel === lvl ? '' : lvl)}
                  >
                    <Text style={[styles.filterPillText, filterLevel === lvl && styles.filterPillTextActive]}>{lvl}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={[styles.primaryButton, isMatching && styles.primaryButtonDisabled]}
                onPress={handleStartMatch}
                disabled={isMatching}
              >
                {isMatching ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Crosshair size={20} color="#fff" style={{ marginRight: 8 }} />
                    <Text style={styles.primaryButtonText}>BẮT ĐẦU GHÉP (10km)</Text>
                  </>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ================= MODAL KẾT QUẢ TÌM TRẬN ================= */}
      <Modal visible={resultsModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { height: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Đã tìm thấy {matchedPlayers.length} người</Text>
              <TouchableOpacity onPress={() => setResultsModalVisible(false)}>
                <X size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {matchedPlayers.length === 0 ? (
              <View style={styles.searchEmpty}>
                <Search size={48} color={Colors.borderLight} />
                <Text style={styles.searchEmptyText}>Không tìm thấy ai phù hợp quanh 10km</Text>
                <TouchableOpacity style={styles.secondaryButton} onPress={() => {
                  setResultsModalVisible(false);
                  setMatchModalVisible(true);
                }}>
                  <Text style={styles.secondaryButtonText}>Thử lại với bộ lọc khác</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {matchedPlayers.map((p) => (
                  <View key={p.userId} style={styles.playerCard}>
                    <Image source={{ uri: p.avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200' }} style={styles.playerAvatar} />
                    <View style={styles.playerInfo}>
                      <Text style={styles.playerName}>{p.fullName}</Text>
                      <Text style={styles.playerMeta}>Level: <Text style={{ fontWeight: 'bold', color: Colors.primary }}>{p.level}</Text> • {p.gender === 'Male' ? 'Nam' : 'Nữ'}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.inviteButton}
                      onPress={() => handleInvite(p)}
                    >
                      <Text style={styles.inviteButtonText}>Mời</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={searchVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.searchModal}>
          <View style={styles.searchModalHeader}>
            <View style={styles.searchModalInputContainer}>
              <Search size={18} color={Colors.textTertiary} />
              <TextInput
                style={styles.searchModalInput}
                placeholder="Tìm sân, giải đấu..."
                placeholderTextColor={Colors.textTertiary}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <X size={18} color={Colors.textTertiary} />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity onPress={() => { setSearchVisible(false); setSearchQuery(''); }} style={styles.searchCancelBtn}>
              <Text style={styles.searchCancelText}>Đóng</Text>
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.searchResults}>
            {searchQuery.trim().length === 0 ? (
              <View style={styles.searchEmpty}>
                <Search size={48} color={Colors.borderLight} />
                <Text style={styles.searchEmptyText}>Nhập từ khóa để tìm kiếm</Text>
              </View>
            ) : (
              <>
                {searchResults.courts.length > 0 && (
                  <View style={styles.searchSection}>
                    <Text style={styles.searchSectionTitle}>Sân ({searchResults.courts.length})</Text>
                    {searchResults.courts.map(court => (
                      <TouchableOpacity
                        key={court.id}
                        style={styles.searchResultItem}
                        onPress={() => {
                          setSearchVisible(false);
                          setSearchQuery('');
                          router.push(`/court-detail?id=${court.id}` as any);
                        }}
                      >
                        <Image source={{ uri: court.image }} style={styles.searchResultImage} />
                        <View style={styles.searchResultInfo}>
                          <Text style={styles.searchResultName}>{court.name}</Text>
                          <View style={styles.searchResultMeta}>
                            <MapPin size={11} color={Colors.textTertiary} />
                            <Text style={styles.searchResultMetaText}>{court.address}</Text>
                          </View>
                        </View>
                        <ChevronRight size={16} color={Colors.textTertiary} />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                {searchResults.tournaments.length > 0 && (
                  <View style={styles.searchSection}>
                    <Text style={styles.searchSectionTitle}>Giải đấu ({searchResults.tournaments.length})</Text>
                    {searchResults.tournaments.map(tournament => (
                      <TouchableOpacity
                        key={tournament.id}
                        style={styles.searchResultItem}
                        onPress={() => {
                          setSearchVisible(false);
                          setSearchQuery('');
                          router.push(`/tournament-detail?id=${tournament.id}` as any);
                        }}
                      >
                        <Image source={{ uri: tournament.image }} style={styles.searchResultImage} />
                        <View style={styles.searchResultInfo}>
                          <Text style={styles.searchResultName}>{tournament.name}</Text>
                          <View style={styles.searchResultMeta}>
                            <MapPin size={11} color={Colors.textTertiary} />
                            <Text style={styles.searchResultMetaText}>{tournament.location}</Text>
                          </View>
                        </View>
                        <ChevronRight size={16} color={Colors.textTertiary} />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
                {searchResults.courts.length === 0 && searchResults.tournaments.length === 0 && (
                  <View style={styles.searchEmpty}>
                    <Text style={styles.searchEmptyIcon}>🔍</Text>
                    <Text style={styles.searchEmptyTitle}>Không tìm thấy</Text>
                    <Text style={styles.searchEmptyText}>Thử từ khóa khác</Text>
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          <View style={styles.statsCard}>
            <View style={styles.statsGradient}>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{userStats.wins}</Text>
                  <Text style={styles.statLabel}>Thắng</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{userStats.totalMatches}</Text>
                  <Text style={styles.statLabel}>Trận đấu</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>#{userStats.rank}</Text>
                  <Text style={styles.statLabel}>Xếp hạng</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>{userStats.level}</Text>
                  <Text style={styles.statLabel}>Level</Text>
                </View>
              </View>
              <View style={styles.xpBar}>
                <View style={styles.xpBarBg}>
                  <View
                    style={[
                      styles.xpBarFill,
                      { width: `${((userStats?.xp || 0) / (userStats?.xpToNext || 1)) * 100}%` }, // SỬA DÒNG NÀY
                    ]}
                  />
                </View>
                <Text style={styles.xpText}>
                  {userStats?.xp || 0}/{userStats?.xpToNext || 1} XP {/* SỬA THÊM DÒNG NÀY CHO CHẮC CÚ */}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/matches' as any)}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#E8F8F0' }]}>
                <Zap color={Colors.primary} size={22} />
              </View>
              <Text style={styles.quickActionText}>Trận mới</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/schedule-create' as any)}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#FFF3E8' }]}>
                <CalendarDays color={Colors.secondary} size={22} />
              </View>
              <Text style={styles.quickActionText}>Đặt lịch</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => setMatchModalVisible(true)}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#FFF8E1' }]}>
                <Search color={Colors.accent} size={22} />
              </View>
              <Text style={styles.quickActionText}>Tìm đối thủ</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/rankings' as any)}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#F0E8FF' }]}>
                <Star color="#8B5CF6" size={22} />
              </View>
              <Text style={styles.quickActionText}>Giải đấu</Text>
            </TouchableOpacity>
          </View>

          {liveMatches.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.liveIndicator}>
                  <View style={styles.liveDot} />
                  <Text style={styles.sectionTitle}>Đang diễn ra</Text>
                </View>
              </View>
              {liveMatches.map(match => (
                <TouchableOpacity
                  key={match.id}
                  style={styles.liveMatchCard}
                  onPress={() => router.push(`/match-chat?id=${match.id}` as any)}
                  testID={`live-match-${match.id}`}
                >
                  <View style={styles.liveMatchHeader}>
                    <View style={styles.liveBadge}>
                      <View style={styles.liveBadgeDot} />
                      <Text style={styles.liveBadgeText}>LIVE</Text>
                    </View>
                    <Text style={styles.liveMatchType}>
                      {match.type === 'doubles' ? 'Doubles' : 'Singles'}
                    </Text>
                  </View>
                  <View style={styles.liveMatchTeams}>
                    <View style={styles.liveTeam}>
                      <View style={styles.teamAvatars}>
                        {match.team1.avatars.map((avatar, i) => (
                          <Image
                            key={i}
                            source={{ uri: avatar }}
                            style={[styles.teamAvatar, i > 0 && styles.teamAvatarOverlap]}
                          />
                        ))}
                      </View>
                      <Text style={styles.teamNames} numberOfLines={1}>
                        {match.team1.players.join(' & ')}
                      </Text>
                    </View>
                    <View style={styles.liveScoreBox}>
                      {match.scores.length > 0 && (
                        <Text style={styles.liveScore}>
                          {match.scores[match.scores.length - 1].team1} -{' '}
                          {match.scores[match.scores.length - 1].team2}
                        </Text>
                      )}
                      <Text style={styles.gameCount}>
                        Game {match.scores.length}
                      </Text>
                    </View>
                    <View style={[styles.liveTeam, styles.liveTeamRight]}>
                      <View style={styles.teamAvatars}>
                        {match.team2.avatars.map((avatar, i) => (
                          <Image
                            key={i}
                            source={{ uri: avatar }}
                            style={[styles.teamAvatar, i > 0 && styles.teamAvatarOverlap]}
                          />
                        ))}
                      </View>
                      <Text style={styles.teamNames} numberOfLines={1}>
                        {match.team2.players.join(' & ')}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.liveMatchCourt}>
                    <MapPin size={12} color={Colors.textTertiary} /> {match.court}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Sân gần đây</Text>
              <TouchableOpacity onPress={() => setSearchVisible(true)}>
                <Text style={styles.seeAll}>Xem tất cả</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.courtsScroll}
            >
              {courts.map(court => (
                <TouchableOpacity
                  key={court.id}
                  style={styles.courtCard}
                  onPress={() => router.push(`/court-detail?id=${court.id}` as any)}
                  testID={`court-${court.id}`}
                >
                  <View style={styles.courtImageContainer}>
                    <Image source={{ uri: court.image }} style={styles.courtImage} />
                    <TouchableOpacity
                      style={styles.favoriteBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        toggleFavorite(court.id);
                      }}
                    >
                      <Heart
                        size={18}
                        color={isFavorite(court.id) ? Colors.error : '#fff'}
                        fill={isFavorite(court.id) ? Colors.error : 'transparent'}
                      />
                    </TouchableOpacity>
                    <View style={[styles.statusBadge, court.isOpen ? styles.openBadge : styles.closedBadge]}>
                      <Text style={styles.statusText}>
                        {court.isOpen ? 'Đang mở' : 'Đã đóng'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.courtInfo}>
                    <Text style={styles.courtName} numberOfLines={1}>{court.name}</Text>
                    <View style={styles.courtMeta}>
                      <MapPin size={12} color={Colors.textTertiary} />
                      <Text style={styles.courtDistance}>{court.distance}</Text>
                      <Star size={12} color={Colors.accent} fill={Colors.accent} />
                      <Text style={styles.courtRating}>{court.rating}</Text>
                    </View>
                    <Text style={styles.courtPrice}>{court.pricePerHour}/giờ</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {upcomingTournaments.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Giải đấu sắp tới</Text>
                <TouchableOpacity onPress={() => router.push('/rankings' as any)}>
                  <Text style={styles.seeAll}>Xem tất cả</Text>
                </TouchableOpacity>
              </View>
              {upcomingTournaments.map(tournament => (
                <TouchableOpacity
                  key={tournament.id}
                  style={styles.tournamentCard}
                  onPress={() => router.push(`/tournament-detail?id=${tournament.id}` as any)}
                  testID={`tournament-${tournament.id}`}
                >
                  <Image source={{ uri: tournament.image }} style={styles.tournamentImage} />
                  <View style={styles.tournamentInfo}>
                    <Text style={styles.tournamentName} numberOfLines={1}>
                      {tournament.name}
                    </Text>
                    <View style={styles.tournamentMeta}>
                      <CalendarDays size={12} color={Colors.textTertiary} />
                      <Text style={styles.tournamentDate}>{tournament.date}</Text>
                    </View>
                    <View style={styles.tournamentMeta}>
                      <MapPin size={12} color={Colors.textTertiary} />
                      <Text style={styles.tournamentLocation} numberOfLines={1}>
                        {tournament.location}
                      </Text>
                    </View>
                    <View style={styles.participantBar}>
                      <View
                        style={[
                          styles.participantFill,
                          {
                            width: `${(tournament.participants / tournament.maxParticipants) * 100}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.participantText}>
                      {tournament.participants}/{tournament.maxParticipants} người
                    </Text>
                  </View>
                  <ChevronRight size={20} color={Colors.textTertiary} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={{ height: 20 }} />
        </Animated.View>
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
  greeting: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  userName: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: Colors.text,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.success,
    borderWidth: 2,
    borderColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  statsCard: {
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: Colors.primary,
    marginBottom: 20,
  },
  statsGradient: {
    padding: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800' as const,
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  xpBar: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  xpBarBg: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  xpBarFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accent,
  },
  xpText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 24,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  quickActionIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.error,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  seeAll: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  liveMatchCard: {
    marginHorizontal: 20,
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  liveMatchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  liveBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.error,
  },
  liveBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.error,
  },
  liveMatchType: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  liveMatchTeams: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  liveTeam: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  liveTeamRight: {
    alignItems: 'center',
  },
  teamAvatars: {
    flexDirection: 'row',
  },
  teamAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: Colors.card,
  },
  teamAvatarOverlap: {
    marginLeft: -10,
  },
  teamNames: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.text,
    textAlign: 'center',
  },
  liveScoreBox: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  liveScore: {
    fontSize: 24,
    fontWeight: '800' as const,
    color: Colors.primary,
  },
  gameCount: {
    fontSize: 11,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  liveMatchCourt: {
    fontSize: 12,
    color: Colors.textTertiary,
    textAlign: 'center',
  },
  courtsScroll: {
    paddingHorizontal: 20,
    gap: 14,
  },
  courtCard: {
    width: 200,
    backgroundColor: Colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  courtImageContainer: {
    position: 'relative',
  },
  courtImage: {
    width: '100%',
    height: 120,
  },
  favoriteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  openBadge: {
    backgroundColor: 'rgba(34,197,94,0.9)',
  },
  closedBadge: {
    backgroundColor: 'rgba(107,114,128,0.9)',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600' as const,
    color: '#fff',
  },
  courtInfo: {
    padding: 12,
    gap: 4,
  },
  courtName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  courtMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  courtDistance: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginRight: 6,
  },
  courtRating: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  courtPrice: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: Colors.primary,
  },
  tournamentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  tournamentImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  tournamentInfo: {
    flex: 1,
    marginLeft: 12,
    gap: 3,
  },
  tournamentName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  tournamentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tournamentDate: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  tournamentLocation: {
    fontSize: 12,
    color: Colors.textTertiary,
    flex: 1,
  },
  participantBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderLight,
    marginTop: 4,
  },
  participantFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  participantText: {
    fontSize: 10,
    color: Colors.textTertiary,
  },
  searchModal: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  searchModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  searchModalInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchModalInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
  },
  searchCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  searchCancelText: {
    fontSize: 15,
    color: Colors.primary,
    fontWeight: '600' as const,
  },
  searchResults: {
    padding: 16,
  },
  searchSection: {
    marginBottom: 20,
    gap: 8,
  },
  searchSectionTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 12,
  },
  searchResultImage: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },
  searchResultInfo: {
    flex: 1,
    gap: 4,
  },
  searchResultName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  searchResultMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  searchResultMetaText: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  searchEmpty: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  searchEmptyIcon: {
    fontSize: 48,
  },
  searchEmptyTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  searchEmptyText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
  },
  filterLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 10,
    marginTop: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  filterPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.card,
    alignItems: 'center',
  },
  filterPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterPillText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  filterPillTextActive: {
    color: '#fff',
  },
  primaryButton: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
    marginBottom: 10,
  },
  primaryButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: Colors.surfaceAlt,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginTop: 20,
  },
  secondaryButtonText: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  playerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    marginBottom: 12,
  },
  playerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  playerInfo: {
    flex: 1,
    marginLeft: 12,
  },
  playerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 4,
  },
  playerMeta: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  inviteButton: {
    backgroundColor: '#E8F8F0',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  inviteButtonText: {
    color: Colors.primary,
    fontWeight: 'bold',
  }
});