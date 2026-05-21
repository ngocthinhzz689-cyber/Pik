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
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, Stack } from 'expo-router';
import { Mail, ArrowLeft, Send, KeyRound, Lock, Eye, EyeOff } from 'lucide-react-native';
import Colors from '@/constants/colors';

type Step = 'email' | 'otp' | 'reset';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [step]);

  const handleSendOTP = async () => {
    if (!email.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập email');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      Alert.alert('Lỗi', 'Email không hợp lệ');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setStep('otp');
      Alert.alert('Thành công', `Mã OTP đã được gửi đến ${email.trim()}`);
    }, 1500);
  };

  const handleVerifyOTP = () => {
    if (!otp.trim() || otp.trim().length < 4) {
      Alert.alert('Lỗi', 'Vui lòng nhập mã OTP hợp lệ');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setStep('reset');
    }, 1000);
  };

  const handleResetPassword = () => {
    if (!newPassword.trim() || newPassword.length < 6) {
      Alert.alert('Lỗi', 'Mật khẩu phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Lỗi', 'Mật khẩu xác nhận không khớp');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      Alert.alert(
        'Thành công',
        'Mật khẩu đã được đặt lại. Vui lòng đăng nhập với mật khẩu mới.',
        [{ text: 'Đăng nhập', onPress: () => router.back() }]
      );
    }, 1500);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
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
            <TouchableOpacity style={styles.backBtn} onPress={() => {
              if (step === 'email') router.back();
              else if (step === 'otp') setStep('email');
              else setStep('otp');
            }}>
              <ArrowLeft size={24} color={Colors.text} />
            </TouchableOpacity>

            <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
              {step === 'email' && (
                <>
                  <View style={styles.iconContainer}>
                    <Mail size={32} color={Colors.primary} />
                  </View>
                  <Text style={styles.title}>Quên mật khẩu?</Text>
                  <Text style={styles.subtitle}>
                    Nhập email đã đăng ký, chúng tôi sẽ gửi mã OTP để đặt lại mật khẩu.
                  </Text>

                  <View style={styles.inputContainer}>
                    <Mail size={20} color={Colors.textTertiary} />
                    <TextInput
                      style={styles.input}
                      placeholder="Email"
                      placeholderTextColor={Colors.textTertiary}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryBtn, !email.trim() && styles.btnDisabled]}
                    onPress={handleSendOTP}
                    disabled={isLoading || !email.trim()}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <>
                        <Send size={18} color="#fff" />
                        <Text style={styles.primaryBtnText}>Gửi mã OTP</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </>
              )}

              {step === 'otp' && (
                <>
                  <View style={styles.iconContainer}>
                    <KeyRound size={32} color={Colors.primary} />
                  </View>
                  <Text style={styles.title}>Nhập mã OTP</Text>
                  <Text style={styles.subtitle}>
                    Mã xác thực đã được gửi đến {email}
                  </Text>

                  <View style={styles.inputContainer}>
                    <KeyRound size={20} color={Colors.textTertiary} />
                    <TextInput
                      style={styles.input}
                      placeholder="Nhập mã OTP"
                      placeholderTextColor={Colors.textTertiary}
                      value={otp}
                      onChangeText={setOtp}
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryBtn, !otp.trim() && styles.btnDisabled]}
                    onPress={handleVerifyOTP}
                    disabled={isLoading || !otp.trim()}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.primaryBtnText}>Xác nhận</Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.resendBtn} onPress={handleSendOTP}>
                    <Text style={styles.resendText}>Gửi lại mã OTP</Text>
                  </TouchableOpacity>
                </>
              )}

              {step === 'reset' && (
                <>
                  <View style={styles.iconContainer}>
                    <Lock size={32} color={Colors.primary} />
                  </View>
                  <Text style={styles.title}>Đặt lại mật khẩu</Text>
                  <Text style={styles.subtitle}>
                    Nhập mật khẩu mới cho tài khoản của bạn.
                  </Text>

                  <View style={styles.inputContainer}>
                    <Lock size={20} color={Colors.textTertiary} />
                    <TextInput
                      style={styles.input}
                      placeholder="Mật khẩu mới"
                      placeholderTextColor={Colors.textTertiary}
                      value={newPassword}
                      onChangeText={setNewPassword}
                      secureTextEntry={!showPassword}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                      {showPassword ? (
                        <EyeOff size={20} color={Colors.textTertiary} />
                      ) : (
                        <Eye size={20} color={Colors.textTertiary} />
                      )}
                    </TouchableOpacity>
                  </View>

                  <View style={styles.inputContainer}>
                    <Lock size={20} color={Colors.textTertiary} />
                    <TextInput
                      style={styles.input}
                      placeholder="Xác nhận mật khẩu"
                      placeholderTextColor={Colors.textTertiary}
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showPassword}
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryBtn, (!newPassword.trim() || !confirmPassword.trim()) && styles.btnDisabled]}
                    onPress={handleResetPassword}
                    disabled={isLoading || !newPassword.trim() || !confirmPassword.trim()}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.primaryBtnText}>Đặt lại mật khẩu</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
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
    paddingVertical: 20,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  content: {
    gap: 16,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800' as const,
    color: Colors.text,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginBottom: 8,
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
  input: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    height: '100%',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    height: 54,
    gap: 8,
    marginTop: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#fff',
  },
  resendBtn: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  resendText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600' as const,
  },
});
