import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    ActivityIndicator,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Send, MapPin, Calendar } from 'lucide-react-native';
import * as signalR from '@microsoft/signalr';
import Colors from '@/constants/colors';
import { useAuth } from '@/providers/AuthProvider';
import { pickMeetApi, API_BASE_URL } from '@/services/api';

// Đồng bộ Interface với cấu trúc trả về từ ChatController C#
interface ChatMessage {
    messageId: number;
    matchId?: number;
    userId: number;
    message: string;
    sentAt: string;
}

export default function MatchChatScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams();
    const matchId = Number(id);
    const { user } = useAuth();

    const currentUserId = user?.user_id || 6;

    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(true);
    const flatListRef = useRef<FlatList>(null);
    const [connection, setConnection] = useState<signalR.HubConnection | null>(null);

    // 1. KẾT NỐI SIGNALR VÀ TẢI LỊCH SỬ TIN NHẮN
    useEffect(() => {
        if (!matchId) return;

        // A. Tải lịch sử tin nhắn cũ từ API Controller
        fetchMessages();

        // B. Khởi tạo SignalR
        const newConnection = new signalR.HubConnectionBuilder()
            .withUrl(`${API_BASE_URL}/matchHub`)
            .withAutomaticReconnect()
            .build();

        newConnection.start()
            .then(() => {
                newConnection.invoke("JoinMatchGroup", matchId);

                newConnection.on("ReceiveMessage", (msg: ChatMessage) => {
                    setMessages(prev => [...prev, msg]);
                });
            })
            .catch(err => console.log("Lỗi kết nối Chat Hub:", err));

        setConnection(newConnection);

        return () => {
            newConnection.stop();
        };
    }, [matchId]);

    // Hàm tải tin nhắn từ API /chat
    const fetchMessages = async () => {
        try {
            const data = await pickMeetApi.getChatHistory(matchId);
            if (Array.isArray(data)) {
                // Map the returned data according to ChatMessage interface
                setMessages(data.map(m => ({
                    messageId: m.messageId,
                    userId: m.userId,
                    message: m.message,
                    sentAt: m.sentAt
                })));
            }
        } catch (e) {
            console.error("Lỗi fetch tin nhắn:", e);
        } finally {
            setLoading(false);
        }
    };

    // 2. HÀM GỬI TIN NHẮN
    const sendMessage = async () => {
        if (!inputText.trim()) return;

        const textToSend = inputText.trim();
        setInputText('');

        try {
            await pickMeetApi.sendMessage(matchId, currentUserId, textToSend);
        } catch (e) {
            Alert.alert('Lỗi', 'Không thể gửi tin nhắn.');
        }
    };

    // Giao diện 1 bong bóng chat
    const renderMessage = ({ item }: { item: ChatMessage }) => {
        const isMe = item.userId === currentUserId;

        return (
            <View style={[styles.messageWrapper, isMe ? styles.messageWrapperMe : styles.messageWrapperThem]}>
                {/* Tạm thời gán text là Đối thủ, sau này có thể map với list user info */}
                {!isMe && <Text style={styles.senderName}>Đối thủ</Text>}
                <View style={[styles.messageBubble, isMe ? styles.messageBubbleMe : styles.messageBubbleThem]}>
                    <Text style={[styles.messageText, isMe ? styles.messageTextMe : styles.messageTextThem]}>
                        {item.message}
                    </Text>
                </View>
                <Text style={styles.timestamp}>
                    {new Date(item.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={24} color={Colors.text} />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <Text style={styles.headerTitle}>Phòng chờ: #{matchId}</Text>
                    <Text style={styles.headerSubtitle}>Hãy thảo luận chốt sân & thời gian</Text>
                </View>
            </View>

            <View style={styles.matchActions}>
                <TouchableOpacity style={styles.actionBtn}>
                    <MapPin size={16} color={Colors.primary} />
                    <Text style={styles.actionText}>Chọn Sân</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn}>
                    <Calendar size={16} color={Colors.primary} />
                    <Text style={styles.actionText}>Chốt Giờ</Text>
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.center}><ActivityIndicator size="large" color={Colors.primary} /></View>
            ) : (
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={(item, index) => item.messageId?.toString() || index.toString()}
                    renderItem={renderMessage}
                    contentContainerStyle={styles.chatContainer}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                    onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
                />
            )}

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder="Nhập tin nhắn..."
                        value={inputText}
                        onChangeText={setInputText}
                        multiline
                    />
                    <TouchableOpacity
                        style={[styles.sendButton, !inputText.trim() && { opacity: 0.5 }]}
                        onPress={sendMessage}
                        disabled={!inputText.trim()}
                    >
                        <Send size={20} color="#fff" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
    backButton: { marginRight: 12 },
    headerInfo: { flex: 1 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: Colors.text },
    headerSubtitle: { fontSize: 12, color: Colors.textSecondary },
    matchActions: { flexDirection: 'row', padding: 10, backgroundColor: Colors.surface, justifyContent: 'space-around', borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
    actionBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F8F0', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, gap: 6 },
    actionText: { color: Colors.primary, fontWeight: 'bold', fontSize: 13 },
    chatContainer: { padding: 16, paddingBottom: 20 },
    messageWrapper: { marginBottom: 16, maxWidth: '80%' },
    messageWrapperMe: { alignSelf: 'flex-end', alignItems: 'flex-end' },
    messageWrapperThem: { alignSelf: 'flex-start', alignItems: 'flex-start' },
    senderName: { fontSize: 11, color: Colors.textTertiary, marginBottom: 4, marginLeft: 4 },
    messageBubble: { padding: 12, borderRadius: 16 },
    messageBubbleMe: { backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
    messageBubbleThem: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.borderLight, borderBottomLeftRadius: 4 },
    messageText: { fontSize: 15 },
    messageTextMe: { color: '#fff' },
    messageTextThem: { color: Colors.text },
    timestamp: { fontSize: 10, color: Colors.textTertiary, marginTop: 4 },
    inputContainer: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, backgroundColor: Colors.card, borderTopWidth: 1, borderTopColor: Colors.borderLight },
    input: { flex: 1, backgroundColor: Colors.background, minHeight: 40, maxHeight: 100, borderRadius: 20, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, fontSize: 15, borderWidth: 1, borderColor: Colors.borderLight },
    sendButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center', marginLeft: 12, marginBottom: -2 },
});