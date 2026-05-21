import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import {
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Check,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/providers/AppProvider';
import { courts } from '@/mocks/courts';
import { Schedule } from '@/types';

type ScheduleType = 'practice' | 'match' | 'tournament' | 'lesson';

export default function ScheduleCreateScreen() {
  const router = useRouter();
  const { addSchedule } = useApp();

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [selectedCourt, setSelectedCourt] = useState<string | null>(null);
  const [scheduleType, setScheduleType] = useState<ScheduleType>('practice');
  const [playerNames, setPlayerNames] = useState('');

  const types: { key: ScheduleType; label: string; color: string }[] = [
    { key: 'practice', label: 'Luyện tập', color: Colors.primary },
    { key: 'match', label: 'Trận đấu', color: Colors.secondary },
    { key: 'tournament', label: 'Giải đấu', color: Colors.accent },
    { key: 'lesson', label: 'Học', color: '#8B5CF6' },
  ];

  const handleCreate = useCallback(() => {
    if (!title.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập tiêu đề');
      return;
    }
    if (!date.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập ngày');
      return;
    }
    if (!time.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập giờ');
      return;
    }

    const courtName = selectedCourt
      ? courts.find(c => c.id === selectedCourt)?.name ?? 'Chưa chọn'
      : 'Chưa chọn';

    const newSchedule: Schedule = {
      id: Date.now().toString(),
      title: title.trim(),
      date: date.trim(),
      time: time.trim(),
      court: courtName,
      players: playerNames
        .split(',')
        .map(n => n.trim())
        .filter(n => n.length > 0),
      type: scheduleType,
    };

    addSchedule(newSchedule);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Thành công', 'Đã tạo lịch chơi mới!', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  }, [title, date, time, selectedCourt, scheduleType, playerNames, addSchedule, router]);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Tạo lịch chơi',
          headerRight: () => (
            <TouchableOpacity onPress={handleCreate} style={styles.saveBtn}>
              <Check size={20} color={Colors.primary} />
              <Text style={styles.saveBtnText}>Lưu</Text>
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Loại</Text>
          <View style={styles.typeGrid}>
            {types.map(type => (
              <TouchableOpacity
                key={type.key}
                style={[
                  styles.typeBtn,
                  scheduleType === type.key && { backgroundColor: type.color + '20', borderColor: type.color },
                ]}
                onPress={() => setScheduleType(type.key)}
              >
                <View style={[styles.typeDot, { backgroundColor: type.color }]} />
                <Text style={[
                  styles.typeText,
                  scheduleType === type.key && { color: type.color },
                ]}>{type.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tiêu đề</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="VD: Luyện tập buổi sáng"
              placeholderTextColor={Colors.textTertiary}
              value={title}
              onChangeText={setTitle}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ngày & Giờ</Text>
          <View style={styles.dateTimeRow}>
            <View style={[styles.inputContainer, { flex: 1 }]}>
              <CalendarDays size={18} color={Colors.textTertiary} />
              <TextInput
                style={styles.inputWithIcon}
                placeholder="2026-02-24"
                placeholderTextColor={Colors.textTertiary}
                value={date}
                onChangeText={setDate}
              />
            </View>
            <View style={[styles.inputContainer, { flex: 1 }]}>
              <Clock size={18} color={Colors.textTertiary} />
              <TextInput
                style={styles.inputWithIcon}
                placeholder="18:00 - 19:30"
                placeholderTextColor={Colors.textTertiary}
                value={time}
                onChangeText={setTime}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Chọn sân</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.courtScroll}>
            {courts.filter(c => c.isOpen).map(court => (
              <TouchableOpacity
                key={court.id}
                style={[
                  styles.courtOption,
                  selectedCourt === court.id && styles.courtOptionActive,
                ]}
                onPress={() => setSelectedCourt(court.id)}
              >
                <MapPin size={14} color={selectedCourt === court.id ? Colors.primary : Colors.textTertiary} />
                <Text style={[
                  styles.courtOptionText,
                  selectedCourt === court.id && styles.courtOptionTextActive,
                ]} numberOfLines={1}>{court.name}</Text>
                <Text style={styles.courtOptionPrice}>{court.pricePerHour}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Người chơi</Text>
          <View style={styles.inputContainer}>
            <Users size={18} color={Colors.textTertiary} />
            <TextInput
              style={styles.inputWithIcon}
              placeholder="Nhập tên, phân cách bằng dấu phẩy"
              placeholderTextColor={Colors.textTertiary}
              value={playerNames}
              onChangeText={setPlayerNames}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.createBtn} onPress={handleCreate}>
          <Text style={styles.createBtnText}>Tạo lịch chơi</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 20,
    gap: 20,
    paddingBottom: 40,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
    gap: 6,
  },
  typeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  typeText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
  },
  inputWithIcon: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  courtScroll: {
    gap: 10,
  },
  courtOption: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
    gap: 4,
    minWidth: 160,
  },
  courtOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight + '10',
  },
  courtOptionText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  courtOptionTextActive: {
    color: Colors.primary,
  },
  courtOptionPrice: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  createBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  createBtnText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#fff',
  },
});
