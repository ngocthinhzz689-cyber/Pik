import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Image } from 'expo-image';
import {
  User,
  Mail,
  Phone,
  Zap,
  Save,
  Camera,
  Shield,
  Bell,
  HelpCircle,
  FileText,
  ChevronRight,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useAuth } from '@/providers/AuthProvider';
import { tokenStorage } from '@/services/api';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, isDemoMode } = useAuth();

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [level, setLevel] = useState(user?.level ?? '3.0');
  const [isSaving, setIsSaving] = useState(false);

  const levels = ['2.0', '2.5', '3.0', '3.5', '4.0', '4.5', '5.0'];

  const handleSave = useCallback(async () => {
    if (!fullName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập họ tên');
      return;
    }

    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      if (user) {
        const updatedUser = {
          ...user,
          full_name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          level,
        };
        await tokenStorage.setUser(updatedUser);
      }

      setTimeout(() => {
        setIsSaving(false);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Thành công', 'Thông tin đã được cập nhật', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }, 800);
    } catch (error) {
      setIsSaving(false);
      Alert.alert('Lỗi', 'Không thể cập nhật thông tin');
    }
  }, [fullName, email, phone, level, user, router]);

  const settingsItems = [
    { icon: Shield, label: 'Bảo mật & Quyền riêng tư', color: '#8B5CF6' },
    { icon: Bell, label: 'Thông báo', color: Colors.secondary },
    { icon: HelpCircle, label: 'Trợ giúp & Hỗ trợ', color: Colors.primary },
    { icon: FileText, label: 'Điều khoản sử dụng', color: Colors.textSecondary },
  ];

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Cài đặt',
          headerRight: () => (
            <TouchableOpacity onPress={handleSave} style={styles.saveHeaderBtn} disabled={isSaving}>
              {isSaving ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <>
                  <Save size={18} color={Colors.primary} />
                  <Text style={styles.saveHeaderText}>Lưu</Text>
                </>
              )}
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.avatarSection}>
          <View style={styles.avatarWrapper}>
            <Image
              source={{ uri: user?.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200' }}
              style={styles.avatar}
            />
            <TouchableOpacity
              style={styles.cameraBtn}
              onPress={() => Alert.alert('Thông báo', 'Chức năng đổi ảnh đại diện sẽ sớm được cập nhật')}
            >
              <Camera size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          {isDemoMode && (
            <View style={styles.demoBadge}>
              <Text style={styles.demoBadgeText}>Chế độ Demo</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>

          <View style={styles.fieldContainer}>
            <View style={styles.fieldLabel}>
              <User size={16} color={Colors.textSecondary} />
              <Text style={styles.fieldLabelText}>Họ tên</Text>
            </View>
            <TextInput
              style={styles.fieldInput}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Nhập họ tên"
              placeholderTextColor={Colors.textTertiary}
            />
          </View>

          <View style={styles.fieldContainer}>
            <View style={styles.fieldLabel}>
              <Mail size={16} color={Colors.textSecondary} />
              <Text style={styles.fieldLabelText}>Email</Text>
            </View>
            <TextInput
              style={styles.fieldInput}
              value={email}
              onChangeText={setEmail}
              placeholder="Nhập email"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.fieldContainer}>
            <View style={styles.fieldLabel}>
              <Phone size={16} color={Colors.textSecondary} />
              <Text style={styles.fieldLabelText}>Số điện thoại</Text>
            </View>
            <TextInput
              style={styles.fieldInput}
              value={phone}
              onChangeText={setPhone}
              placeholder="Nhập số điện thoại"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Trình độ</Text>
          <View style={styles.levelGrid}>
            {levels.map(l => (
              <TouchableOpacity
                key={l}
                style={[styles.levelBtn, level === l && styles.levelBtnActive]}
                onPress={() => setLevel(l)}
              >
                <Zap size={14} color={level === l ? '#fff' : Colors.textSecondary} />
                <Text style={[styles.levelBtnText, level === l && styles.levelBtnTextActive]}>
                  {l}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Khác</Text>
          {settingsItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.settingsItem}
              onPress={() => Alert.alert(item.label, 'Tính năng sẽ sớm được cập nhật')}
            >
              <View style={[styles.settingsIcon, { backgroundColor: item.color + '15' }]}>
                <item.icon size={18} color={item.color} />
              </View>
              <Text style={styles.settingsLabel}>{item.label}</Text>
              <ChevronRight size={18} color={Colors.textTertiary} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isSaving}>
          {isSaving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>Lưu thay đổi</Text>
          )}
        </TouchableOpacity>

        <View style={styles.versionInfo}>
          <Text style={styles.versionText}>PickMeet v1.0.0</Text>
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
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
    gap: 20,
  },
  saveHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  saveHeaderText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.primary,
  },
  avatarSection: {
    alignItems: 'center',
    gap: 8,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: Colors.primary,
  },
  cameraBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.background,
  },
  demoBadge: {
    backgroundColor: Colors.warning + '20',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  demoBadgeText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.warning,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  fieldContainer: {
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 8,
  },
  fieldLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fieldLabelText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  fieldInput: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '600' as const,
    paddingVertical: 2,
  },
  levelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  levelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.cardBorder,
    gap: 6,
  },
  levelBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  levelBtnText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  levelBtnTextActive: {
    color: '#fff',
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 12,
  },
  settingsIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#fff',
  },
  versionInfo: {
    alignItems: 'center',
  },
  versionText: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
});