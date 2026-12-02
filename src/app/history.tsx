// =========================================================
// 記録の画面(タブの2つ目)
// 上に今月の科目ごとの内訳、下に日ごとの記録を新しい順に並べる
// =========================================================

import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset } from '@/constants/theme';
import { T } from '@/constants/tsumiage';
import {
  bySubject,
  clockText,
  dateLabel,
  deleteSession,
  durationText,
  groupByDay,
  monthKey,
  Session,
  totalMs,
  useStudy,
} from '@/lib/study';

export default function HistoryScreen() {
  const data = useStudy(); // タイマーで記録すると、ここも自動で書き直される
  const now = Date.now();

  const month = data.sessions.filter((s) => monthKey(s.start) === monthKey(now));
  const monthRows = bySubject(month);
  const monthMs = totalMs(month);
  const days = groupByDay(data.sessions);

  // 長押しで1件消す(消す前に確認する)
  function confirmDelete(s: Session) {
    Alert.alert(
      'この記録を消しますか?',
      `${dateLabel(s.start)} ${clockText(s.start)}〜${clockText(s.end)} ${s.subject}`,
      [
        { text: 'やめる', style: 'cancel' },
        { text: '消す', style: 'destructive', onPress: () => deleteSession(s.id) },
      ],
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={days}
        keyExtractor={(d) => d.key}
        contentContainerStyle={styles.container}
        ListHeaderComponent={
          <View style={styles.month}>
            <Text style={styles.monthLabel}>今月の合計</Text>
            <Text style={styles.monthValue}>{durationText(monthMs)}</Text>
            {/* 科目ごとの横棒グラフ(いちばん多い科目を100%として長さを決める) */}
            {monthRows.map((row) => (
              <View key={row.subject} style={styles.subject}>
                <View style={styles.subjectHead}>
                  <Text style={styles.subjectName}>{row.subject}</Text>
                  <Text style={styles.subjectTime}>{durationText(row.ms)}</Text>
                </View>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${(row.ms / monthRows[0].ms) * 100}%` }]} />
                </View>
              </View>
            ))}
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>まだ記録がありません。</Text>}
        ListFooterComponent={days.length > 0 ? <Text style={styles.hint}>記録を長押しすると消せます。</Text> : undefined}
        renderItem={({ item }) => (
          <View style={styles.day}>
            <View style={styles.dayHead}>
              <Text style={styles.dayDate}>{dateLabel(item.date)}</Text>
              <Text style={styles.dayTotal}>{durationText(item.ms)}</Text>
            </View>
            {item.sessions.map((s) => (
              <Pressable
                key={s.id}
                onLongPress={() => confirmDelete(s)}
                accessibilityHint="長押しで記録を消す"
                style={({ pressed }) => [styles.session, pressed && styles.pressed]}>
                <Text style={styles.sessionTime}>
                  {clockText(s.start)}〜{clockText(s.end)}
                </Text>
                <Text style={styles.sessionSubject} numberOfLines={1}>{s.subject}</Text>
                <Text style={styles.sessionLength}>{durationText(s.end - s.start)}</Text>
              </Pressable>
            ))}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.paper },
  container: { padding: 20, paddingBottom: BottomTabInset + 32, gap: 12 },

  month: { backgroundColor: T.board, borderRadius: 20, padding: 20, gap: 10, marginBottom: 8 },
  monthLabel: { fontSize: 14, fontWeight: '700', color: T.boardSoft },
  monthValue: { fontSize: 34, fontWeight: '800', color: T.chalk },
  subject: { gap: 4 },
  subjectHead: { flexDirection: 'row', justifyContent: 'space-between' },
  subjectName: { fontSize: 14, color: T.chalk },
  subjectTime: { fontSize: 14, fontWeight: '700', color: T.chalk },
  bar: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4, backgroundColor: T.accent },

  day: { backgroundColor: T.white, borderRadius: 16, padding: 16, gap: 8 },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between' },
  dayDate: { fontSize: 16, fontWeight: '800', color: T.ink },
  dayTotal: { fontSize: 16, fontWeight: '800', color: T.board },
  session: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: T.line,
  },
  sessionTime: { fontSize: 14, color: T.sub, fontVariant: ['tabular-nums'] },
  sessionSubject: { flex: 1, fontSize: 15, color: T.ink },
  sessionLength: { fontSize: 14, fontWeight: '700', color: T.ink },
  pressed: { opacity: 0.5 },

  empty: { fontSize: 15, color: T.sub, textAlign: 'center', marginTop: 24 },
  hint: { fontSize: 13, color: T.sub, textAlign: 'center', marginTop: 8 },
});
