import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Dimensions, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Swiper from 'react-native-deck-swiper';
import { Image } from 'expo-image';
import Colors from '@/constants/colors';
import { useAuth } from '@/providers/AuthProvider';
import { pickMeetApi, PlayerCard, SwipeResult } from '@/services/api';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

export default function MatchSwipeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [cards, setCards] = useState<PlayerCard[]>([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  const userId = user?.user_id;

  const loadCards = useCallback(async () => {
    if (!userId) return;
    try {
      setLoading(true);
      const data = await pickMeetApi.getNearbyPlayers(userId);
      setCards(data);
    } catch (err: any) {
      console.error(err);
      Alert.alert('Lỗi', err.message || 'Không tải được danh sách đối thủ gần bạn');
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const handleSwipe = async (cardIndex: number, action: 'like' | 'skip') => {
    if (!userId) return;
    const card = cards[cardIndex];
    if (!card) return;

    setCards(prev => prev.filter((_, idx) => idx !== cardIndex));

    try {
      const res: SwipeResult = await pickMeetApi.swipe(userId, card.userId, action);

      if (res.isMatch && res.matchId) {
        Alert.alert(
          'Đã match!',
          `Bạn và ${card.fullName} đã match.`,
          [
            {
              text: 'Xem chi tiết trận',
              onPress: () => router.push(`/match-detail?id=${res.matchId}` as any),
            },
            { text: 'Đóng', style: 'cancel' },
          ],
        );
      }
    } catch (err: any) {
      console.error(err);
      Alert.alert('Lỗi swipe', err.message || 'Có lỗi xảy ra khi gửi swipe');
    }
  };

  if (!userId) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.text}>Vui lòng đăng nhập để tìm đối thủ.</Text>
      </SafeAreaView>
    );
  }

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.text}>Đang tìm đối thủ gần bạn...</Text>
      </SafeAreaView>
    );
  }

  if (!cards.length) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.text}>Hiện chưa có ai gần bạn để swipe. Thử lại sau nhé!</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {loading && (
        <View style={styles.loadingBadge}>
          <ActivityIndicator size="small" color="#fff" />
          <Text style={styles.loadingBadgeText}>Đang tải...</Text>
        </View>
      )}

      <Swiper
        cards={cards}
        renderCard={card => <PlayerCardView card={card} />}
        backgroundColor="transparent"
        stackSize={3}
        cardHorizontalMargin={16}
        cardVerticalMargin={32}
        onSwipedRight={index => handleSwipe(index, 'like')}
        onSwipedLeft={index => handleSwipe(index, 'skip')}
        onSwipedAll={loadCards}
        disableTopSwipe
        disableBottomSwipe
        overlayLabels={{
          left: {
            title: 'SKIP',
            style: { label: styles.overlayLeftLabel, wrapper: styles.overlayWrapper },
          },
          right: {
            title: 'LIKE',
            style: { label: styles.overlayRightLabel, wrapper: styles.overlayWrapper },
          },
        }}
      />
    </SafeAreaView>
  );
}

const PlayerCardView = ({ card }: { card: PlayerCard }) => {
  return (
    <View style={styles.card}>
      {card.avatarUrl ? (
        <Image source={{ uri: card.avatarUrl }} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, styles.avatarPlaceholder]}>
          <Text style={styles.avatarInitial}>
            {card.fullName?.charAt(0)?.toUpperCase() ?? '?'}
          </Text>
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.name}>{card.fullName}</Text>
        <Text style={styles.meta}>
          Trình độ: <Text style={styles.metaHighlight}>{card.level ?? 'N/A'}</Text>
        </Text>
        <Text style={styles.meta}>
          Cách bạn: <Text style={styles.metaHighlight}>{card.distanceKm.toFixed(1)} km</Text>
        </Text>
        <Text style={styles.meta}>
          Thời gian rảnh: <Text style={styles.metaHighlight}>{card.availableTime ?? 'Không rõ'}</Text>
        </Text>
        <Text style={styles.meta}>
          Điểm phù hợp: <Text style={styles.metaHighlight}>{card.compatibilityScore.toFixed(1)}</Text>
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050816',
  },
  center: {
    flex: 1,
    backgroundColor: '#050816',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  text: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 12,
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 20,
    overflow: 'hidden',
    width: width - 32,
    height: '80%',
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  avatar: {
    width: '100%',
    height: '55%',
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1f2937',
  },
  avatarInitial: {
    fontSize: 48,
    color: '#9ca3af',
    fontWeight: 'bold',
  },
  info: {
    padding: 16,
  },
  name: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  meta: {
    color: '#d1d5db',
    fontSize: 14,
    marginTop: 2,
  },
  metaHighlight: {
    color: '#f97316',
    fontWeight: '600',
  },
  loadingBadge: {
    position: 'absolute',
    top: 12,
    right: 16,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(15,23,42,0.9)',
  },
  loadingBadgeText: {
    color: '#fff',
    marginLeft: 6,
    fontSize: 12,
  },
  overlayWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayLeftLabel: {
    borderColor: '#ef4444',
    color: '#ef4444',
    borderWidth: 2,
    fontSize: 24,
    fontWeight: '800',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  overlayRightLabel: {
    borderColor: '#22c55e',
    color: '#22c55e',
    borderWidth: 2,
    fontSize: 24,
    fontWeight: '800',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
});

