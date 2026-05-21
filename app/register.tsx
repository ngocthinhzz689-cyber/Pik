import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { User, Mail, Phone, Lock, Eye, EyeOff, ChevronRight, ChevronLeft } from 'lucide-react-native';
import Colors from '@/constants/colors';
import { useAuth } from '@/providers/AuthProvider';

const LEVELS = ['2.0', '2.5', '3.0', '3.5', '4.0', '4.5', '5.0'];

export default function RegisterScreen() {
  const router = useRouter();
  const { register, isRegistering, registerError } = useAuth();

  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [level, setLevel] = useState<string>('3.0');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [focusedField, setFocusedField] = useState<string>('');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const isFormValid = fullName.trim() && email.trim() && phone.trim() && password.length >= 6 && password === confirmPassword;

  const handleRegister = async () => {
    if (!fullName.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập họ tên');
      return;
    }
    if (!email.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập email');
      return;
    }
    if (!phone.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập số điện thoại');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Lỗi', 'Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
      return;
    }

    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        level,
      });
    } catch (error: any) {
      Alert.alert('Đăng ký thất bại', error.message || 'Không thể kết nối server.');
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
              <TouchableOpacity
                style={styles.backBtn}
                onPress={() => router.back()}
                testID="register-back-btn"
              >
                <ChevronLeft size={24} color={Colors.text} />
              </TouchableOpacity>

              <View style={styles.headerSection}>
                <Text style={styles.title}>Tạo tài khoản</Text>
                <Text style={styles.subtitle}>Tham gia cộng đồng Pickleball ngay!</Text>
              </View>

              <View style={styles.formSection}>
                <View style={[styles.inputContainer, focusedField === 'name' && styles.inputFocused]}>
                  <User size={20} color={focusedField === 'name' ? Colors.primary : Colors.textTertiary} />
                  <TextInput
                    style={styles.input}
                    placeholder="Họ và tên"
                    placeholderTextColor={Colors.textTertiary}
                    value={fullName}
                    onChangeText={setFullName}
                    onFocus={() => setFocusedField('name')}
                    onBlur={() => setFocusedField('')}
                    testID="register-name-input"
                  />
                </View>

                <View style={[styles.inputContainer, focusedField === 'email' && styles.inputFocused]}>
                  <Mail size={20} color={focusedField === 'email' ? Colors.primary : Colors.textTertiary} />
                  <TextInput
                    style={styles.input}
                    placeholder="Email"
                    placeholderTextColor={Colors.textTertiary}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField('')}
                    testID="register-email-input"
                  />
                </View>

                <View style={[styles.inputContainer, focusedField === 'phone' && styles.inputFocused]}>
                  <Phone size={20} color={focusedField === 'phone' ? Colors.primary : Colors.textTertiary} />
                  <TextInput
                    style={styles.input}
                    placeholder="Số điện thoại"
                    placeholderTextColor={Colors.textTertiary}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    onFocus={() => setFocusedField('phone')}
                    onBlur={() => setFocusedField('')}
                    testID="register-phone-input"
                  />
                </View>

                <View style={[styles.inputContainer, focusedField === 'password' && styles.inputFocused]}>
                  <Lock size={20} color={focusedField === 'password' ? Colors.primary : Colors.textTertiary} />
                  <TextInput
                    style={styles.input}
                    placeholder="Mật khẩu (ít nhất 6 ký tự)"
                    placeholderTextColor={Colors.textTertiary}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField('')}
                    testID="register-password-input"
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                    {showPassword ? (
                      <EyeOff size={20} color={Colors.textTertiary} />
                    ) : (
                      <Eye size={20} color={Colors.textTertiary} />
                    )}
                  </TouchableOpacity>
                </View>

                <View style={[styles.inputContainer, focusedField === 'confirm' && styles.inputFocused]}>
                  <Lock size={20} color={focusedField === 'confirm' ? Colors.primary : Colors.textTertiary} />
                  <TextInput
                    style={styles.input}
                    placeholder="Xác nhận mật khẩu"
                    placeholderTextColor={Colors.textTertiary}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPassword}
                    onFocus={() => setFocusedField('confirm')}
                    onBlur={() => setFocusedField('')}
                    testID="register-confirm-input"
                  />
                </View>

                <View style={styles.levelSection}>
                  <Text style={styles.levelLabel}>Trình độ chơi</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.levelRow}>
                    {LEVELS.map((l) => (
                      <TouchableOpacity
                        key={l}
                        style={[styles.levelChip, level === l && styles.levelChipActive]}
                        onPress={() => setLevel(l)}
                      >
                        <Text style={[styles.levelChipText, level === l && styles.levelChipTextActive]}>
                          {l}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>

              {registerError && (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{registerError}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.registerBtn, !isFormValid && styles.registerBtnDisabled]}
                onPress={handleRegister}
                disabled={isRegistering || !isFormValid}
                activeOpacity={0.8}
                testID="register-submit-btn"
              >
                {isRegistering ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.registerBtnText}>Đăng ký</Text>
                    <ChevronRight size={20} color="#fff" />
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.loginLink}
                onPress={() => router.back()}
                testID="go-login-btn"
              >
                <Text style={styles.loginLinkText}>
                  Đã có tài khoản?{' '}
                  <Text style={styles.loginLinkBold}>Đăng nhập</Text>
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F7F4',
  },
  safe: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  headerSection: {
    marginBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: '900' as const,
    color: Colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  formSection: {
    gap: 12,
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 54,
    gap: 12,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
  },
  inputFocused: {
    borderColor: Colors.primary,
    backgroundColor: '#fff',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    height: '100%',
  },
  levelSection: {
    marginTop: 4,
  },
  levelLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 10,
  },
  levelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  levelChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
  },
  levelChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  levelChipText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: Colors.textSecondary,
  },
  levelChipTextActive: {
    color: '#fff',
  },
  errorBanner: {
    backgroundColor: Colors.error + '15',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.error + '30',
  },
  errorText: {
    fontSize: 13,
    color: Colors.error,
    textAlign: 'center' as const,
    fontWeight: '500' as const,
  },
  registerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    height: 54,
    gap: 6,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  registerBtnDisabled: {
    opacity: 0.5,
  },
  registerBtnText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#fff',
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  loginLinkText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  loginLinkBold: {
    color: Colors.primary,
    fontWeight: '700' as const,
  },
});