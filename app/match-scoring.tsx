import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Image } from 'expo-image';
import {
  Plus,
  Minus,
  RotateCcw,
  Check,
  MapPin,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/providers/AppProvider';

export default function MatchScoringScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { userMatches, updateMatchResult } = useApp();

  const existingMatch = id ? userMatches.find(m => m.id === id) : null;

  const [team1Score, setTeam1Score] = useState(
    existingMatch?.scores?.length
      ? existingMatch.scores[existingMatch.scores.length - 1].team1
      : 0
  );
  const [team2Score, setTeam2Score] = useState(
    existingMatch?.scores?.length
      ? existingMatch.scores[existingMatch.scores.length - 1].team2
      : 0
  );
  const [currentGame, setCurrentGame] = useState(
    existingMatch?.scores?.length ?? 1
  );
  const [completedGames, setCompletedGames] = useState<Array<{ team1: number; team2: number }>>(
    existingMatch?.scores?.slice(0, -1) ?? []
  );
  const [serving, setServing] = useState<1 | 2>(1);

  const team1Names = existingMatch?.team1.players ?? ['Đội 1'];
  const team2Names = existingMatch?.team2.players ?? ['Đội 2'];
  const team1Avatars = existingMatch?.team1.avatars ?? [];
  const team2Avatars = existingMatch?.team2.avatars ?? [];

  const addPoint = useCallback((team: 1 | 2) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (team === 1) {
      setTeam1Score(prev => prev + 1);
      if (serving !== 1) setServing(1);
    } else {
      setTeam2Score(prev => prev + 1);
      if (serving !== 2) setServing(2);
    }
  }, [serving]);

  const removePoint = useCallback((team: 1 | 2) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (team === 1) {
      setTeam1Score(prev => Math.max(0, prev - 1));
    } else {
      setTeam2Score(prev => Math.max(0, prev - 1));
    }
  }, []);

  const endGame = useCallback(() => {
    if (team1Score === 0 && team2Score === 0) {
      Alert.alert('Lỗi', 'Chưa có điểm nào được ghi');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCompletedGames(prev => [...prev, { team1: team1Score, team2: team2Score }]);
    setTeam1Score(0);
    setTeam2Score(0);
    setCurrentGame(prev => prev + 1);
    setServing(1);
  }, [team1Score, team2Score]);

  const resetGame = useCallback(() => {
    Alert.alert('Xác nhận', 'Bạn có muốn reset game hiện tại?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          setTeam1Score(0);
          setTeam2Score(0);
          setServing(1);
        },
      },
    ]);
  }, []);

  const endMatch = useCallback(() => {
    const allGames = [...completedGames];
    if (team1Score > 0 || team2Score > 0) {
      allGames.push({ team1: team1Score, team2: team2Score });
    }
    if (allGames.length === 0) {
      Alert.alert('Lỗi', 'Chưa có game nào');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const t1Wins = allGames.filter(g => g.team1 > g.team2).length;
    const t2Wins = allGames.filter(g => g.team2 > g.team1).length;

    if (existingMatch) {
      updateMatchResult(existingMatch.id, allGames);
      console.log('[MatchScoring] Match result saved:', existingMatch.id);
    }

    Alert.alert(
      'Kết thúc trận đấu',
      `${team1Names.join(' & ')}: ${t1Wins} game\n${team2Names.join(' & ')}: ${t2Wins} game\n\n${t1Wins > t2Wins ? team1Names.join(' & ') : team2Names.join(' & ')} thắng!`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
  }, [completedGames, team1Score, team2Score, team1Names, team2Names, router, existingMatch, updateMatchResult]);

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: existingMatch ? `Game ${currentGame}` : 'Ghi điểm',
          headerRight: () => (
            <TouchableOpacity onPress={endMatch} style={styles.endMatchBtn}>
              <Text style={styles.endMatchText}>Kết thúc</Text>
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {existingMatch && (
          <View style={styles.matchInfo}>
            <MapPin size={14} color={Colors.textTertiary} />
            <Text style={styles.matchInfoText}>{existingMatch.court}</Text>
          </View>
        )}

        {completedGames.length > 0 && (
          <View style={styles.previousGames}>
            <Text style={styles.previousTitle}>Games đã chơi</Text>
            <View style={styles.gamesRow}>
              {completedGames.map((game, i) => (
                <View key={i} style={styles.gameChip}>
                  <Text style={styles.gameChipLabel}>G{i + 1}</Text>
                  <Text style={[
                    styles.gameChipScore,
                    game.team1 > game.team2 && { color: Colors.primary },
                  ]}>{game.team1}</Text>
                  <Text style={styles.gameChipDash}>-</Text>
                  <Text style={[
                    styles.gameChipScore,
                    game.team2 > game.team1 && { color: Colors.primary },
                  ]}>{game.team2}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.scoreBoard}>
          <View style={styles.scoreTeam}>
            <View style={styles.teamHeader}>
              {team1Avatars.length > 0 && (
                <View style={styles.scoringAvatars}>
                  {team1Avatars.map((a, i) => (
                    <Image key={i} source={{ uri: a }} style={[styles.scoringAvatar, i > 0 && { marginLeft: -8 }]} />
                  ))}
                </View>
              )}
              <Text style={styles.scoreTeamName} numberOfLines={1}>
                {team1Names.join('\n& ')}
              </Text>
              {serving === 1 && (
                <View style={styles.servingBadge}>
                  <Text style={styles.servingText}>Giao</Text>
                </View>
              )}
            </View>
            <Text style={styles.scoreValue}>{team1Score}</Text>
            <View style={styles.scoreButtons}>
              <TouchableOpacity
                style={styles.scoreBtn}
                onPress={() => addPoint(1)}
                testID="team1-add"
              >
                <Plus size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.scoreBtnMinus}
                onPress={() => removePoint(1)}
                testID="team1-minus"
              >
                <Minus size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.scoreDivider}>
            <View style={styles.dividerLine} />
            <Text style={styles.vsLabel}>VS</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.scoreTeam}>
            <View style={styles.teamHeader}>
              {team2Avatars.length > 0 && (
                <View style={styles.scoringAvatars}>
                  {team2Avatars.map((a, i) => (
                    <Image key={i} source={{ uri: a }} style={[styles.scoringAvatar, i > 0 && { marginLeft: -8 }]} />
                  ))}
                </View>
              )}
              <Text style={styles.scoreTeamName} numberOfLines={1}>
                {team2Names.join('\n& ')}
              </Text>
              {serving === 2 && (
                <View style={styles.servingBadge}>
                  <Text style={styles.servingText}>Giao</Text>
                </View>
              )}
            </View>
            <Text style={styles.scoreValue}>{team2Score}</Text>
            <View style={styles.scoreButtons}>
              <TouchableOpacity
                style={[styles.scoreBtn, { backgroundColor: Colors.secondary }]}
                onPress={() => addPoint(2)}
                testID="team2-add"
              >
                <Plus size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.scoreBtnMinus}
                onPress={() => removePoint(2)}
                testID="team2-minus"
              >
                <Minus size={20} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.controlButtons}>
          <TouchableOpacity style={styles.controlBtn} onPress={() => setServing(s => s === 1 ? 2 : 1)}>
            <RotateCcw size={18} color={Colors.textSecondary} />
            <Text style={styles.controlBtnText}>Đổi giao</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.controlBtn} onPress={resetGame}>
            <RotateCcw size={18} color={Colors.error} />
            <Text style={[styles.controlBtnText, { color: Colors.error }]}>Reset</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.controlBtn, styles.endGameBtn]} onPress={endGame}>
            <Check size={18} color="#fff" />
            <Text style={styles.endGameBtnText}>Kết thúc game</Text>
          </TouchableOpacity>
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
    gap: 20,
  },
  endMatchBtn: {
    backgroundColor: Colors.error + '15',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  endMatchText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.error,
  },
  matchInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  matchInfoText: {
    fontSize: 13,
    color: Colors.textTertiary,
  },
  previousGames: {
    gap: 8,
  },
  previousTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  gamesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  gameChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 4,
  },
  gameChipLabel: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: Colors.textTertiary,
    marginRight: 4,
  },
  gameChipScore: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  gameChipDash: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  scoreBoard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
  },
  scoreTeam: {
    flex: 1,
    alignItems: 'center',
    gap: 16,
  },
  teamHeader: {
    alignItems: 'center',
    gap: 6,
  },
  scoringAvatars: {
    flexDirection: 'row',
  },
  scoringAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: Colors.card,
  },
  scoreTeamName: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.text,
    textAlign: 'center',
  },
  servingBadge: {
    backgroundColor: Colors.accent + '30',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  servingText: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: '#B8860B',
  },
  scoreValue: {
    fontSize: 56,
    fontWeight: '900' as const,
    color: Colors.text,
    lineHeight: 64,
  },
  scoreButtons: {
    alignItems: 'center',
    gap: 8,
  },
  scoreBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreBtnMinus: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreDivider: {
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 8,
  },
  dividerLine: {
    width: 1,
    height: 40,
    backgroundColor: Colors.borderLight,
  },
  vsLabel: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: Colors.textTertiary,
  },
  controlButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  controlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    gap: 6,
  },
  controlBtnText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  endGameBtn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  endGameBtnText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: '#fff',
  },
});
