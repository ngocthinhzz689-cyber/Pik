import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import {
  Star,
  MapPin,
  Clock,
  Heart,
  Phone,
  Navigation,
  CheckCircle,
  Users,
} from 'lucide-react-native';
import { Linking, Platform } from 'react-native';
import Colors from '@/constants/colors';
import { courts } from '@/mocks/courts';
import { useApp } from '@/providers/AppProvider';

export default function CourtDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isFavorite, toggleFavorite } = useApp();

  const court = courts.find(c => c.id === id);

  if (!court) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Không tìm thấy' }} />
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Sân không tồn tại</Text>
        </View>
      </View>
    );
  }

  const favorite = isFavorite(court.id);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: court.name,
          headerRight: () => (
            <TouchableOpacity onPress={() => toggleFavorite(court.id)} style={styles.headerHeart}>
              <Heart
                size={22}
                color={favorite ? Colors.error : Colors.textTertiary}
                fill={favorite ? Colors.error : 'transparent'}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView showsVerticalScrollIndicator={false}>
        <Image source={{ uri: court.image }} style={styles.heroImage} />

        <View style={styles.content}>
          <View style={styles.nameRow}>
            <View style={styles.nameSection}>
              <Text style={styles.courtName}>{court.name}</Text>
              <View style={styles.ratingRow}>
                <Star size={16} color={Colors.accent} fill={Colors.accent} />
                <Text style={styles.ratingText}>{court.rating}</Text>
                <Text style={styles.reviewCount}>({court.reviewCount} đánh giá)</Text>
              </View>
            </View>
            <View style={[styles.statusChip, court.isOpen ? styles.openChip : styles.closedChip]}>
              <View style={[styles.statusDot, { backgroundColor: court.isOpen ? Colors.success : Colors.error }]} />
              <Text style={[styles.statusText, { color: court.isOpen ? Colors.success : Colors.error }]}>
                {court.isOpen ? 'Đang mở' : 'Đã đóng'}
              </Text>
            </View>
          </View>

          <View style={styles.infoCards}>
            <View style={styles.infoCard}>
              <MapPin size={18} color={Colors.primary} />
              <View>
                <Text style={styles.infoLabel}>Địa chỉ</Text>
                <Text style={styles.infoValue}>{court.address}</Text>
              </View>
            </View>
            <View style={styles.infoCard}>
              <Navigation size={18} color={Colors.secondary} />
              <View>
                <Text style={styles.infoLabel}>Khoảng cách</Text>
                <Text style={styles.infoValue}>{court.distance}</Text>
              </View>
            </View>
            <View style={styles.infoCard}>
              <Users size={18} color="#8B5CF6" />
              <View>
                <Text style={styles.infoLabel}>Số sân</Text>
                <Text style={styles.infoValue}>{court.courts} sân</Text>
              </View>
            </View>
          </View>

          <View style={styles.priceSection}>
            <Text style={styles.sectionTitle}>Giá thuê</Text>
            <View style={styles.priceCard}>
              <Clock size={18} color={Colors.primary} />
              <Text style={styles.priceText}>{court.pricePerHour}</Text>
              <Text style={styles.priceUnit}>/ giờ</Text>
            </View>
          </View>

          <View style={styles.amenitiesSection}>
            <Text style={styles.sectionTitle}>Tiện ích</Text>
            <View style={styles.amenitiesList}>
              {court.amenities.map((amenity, i) => (
                <View key={i} style={styles.amenityChip}>
                  <CheckCircle size={14} color={Colors.primary} />
                  <Text style={styles.amenityText}>{amenity}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.bookBtn}
              onPress={() => {
                router.push('/schedule-create' as any);
              }}
            >
              <Text style={styles.bookBtnText}>Đặt sân ngay</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.callBtn}
              onPress={() => {
                const phoneNumber = '0901234567';
                const url = Platform.OS === 'web' ? `tel:${phoneNumber}` : `tel:${phoneNumber}`;
                Linking.canOpenURL(url).then(supported => {
                  if (supported) {
                    Linking.openURL(url);
                  } else {
                    Alert.alert('Liên hệ', `Số điện thoại: ${phoneNumber}`);
                  }
                }).catch(() => {
                  Alert.alert('Liên hệ', `Số điện thoại: ${phoneNumber}`);
                });
              }}
            >
              <Phone size={20} color={Colors.primary} />
            </TouchableOpacity>
          </View>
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
  headerHeart: {
    padding: 4,
  },
  heroImage: {
    width: '100%',
    height: 220,
  },
  content: {
    padding: 20,
    gap: 20,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  nameSection: {
    flex: 1,
    gap: 6,
  },
  courtName: {
    fontSize: 22,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  reviewCount: {
    fontSize: 13,
    color: Colors.textTertiary,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 6,
  },
  openChip: {
    backgroundColor: Colors.success + '15',
  },
  closedChip: {
    backgroundColor: Colors.error + '15',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700' as const,
  },
  infoCards: {
    gap: 10,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 12,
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
  priceSection: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  priceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight + '15',
    padding: 16,
    borderRadius: 14,
    gap: 10,
  },
  priceText: {
    fontSize: 20,
    fontWeight: '800' as const,
    color: Colors.primary,
  },
  priceUnit: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  amenitiesSection: {
    gap: 10,
  },
  amenitiesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  amenityText: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '500' as const,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  bookBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  bookBtnText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#fff',
  },
  callBtn: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
});