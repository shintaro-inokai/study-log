// =========================================================
// タイマーの画面(タブの1つ目)
// 科目を選んで「始める」→ 終わったら「終える」で、1回分の記録になる
// =========================================================

import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset } from '@/constants/theme';
import { T } from '@/constants/tsumiage';
import {
  bySubject,
  cancelTimer,
  dateLabel,
  dayKey,
  durationText,
  monthKey,
  monthPlan,
  startTimer,
  stopTimer,
  stopwatchText,
  totalMs,
  useStudy,
  withRunning,
} from '@/lib/study';

export default function TimerScreen() {
  // ---- 1秒ごとに今の時刻を更新(タイマーの表示を進める) ----
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer); // 画面を閉じたら止める
  }, []);

  const data = useStudy();
  const running = data.running;

  // 選んでいる科目(計測中はその科目、そうでなければ最初の科目)
  const [picked, setPicked] = useState<string | null>(null);
  const subject = running?.subject ?? (picked && data.subjects.includes(picked) ? picked : data.subjects[0]);

  // ---- 集計(計測中の分も含める) ----
  const all = withRunning(data, now);
  const today = all.filter((s) => dayKey(s.start) === dayKey(now));
  const month = all.filter((s) => monthKey(s.start) === monthKey(now));
  const monthMs = totalMs(month);
  const plan = monthPlan(monthMs, data.targetHours, now);

  function onStart() {
    if (!subject) return;
    startTimer(subject);
    setNow(Date.now()); // 画面の「今」もすぐ進める(1秒待つ間にマイナス表示にならないように)
  }

  function onStop() {
    if (running && now - running.start < 60_000) {
      // 1分未満は記録に残らないので、確認する
      Alert.alert('1分未満です', '1分未満の計測は記録に残りません。終えますか?', [
        { text: '続ける', style: 'cancel' },
        { text: '終える', style: 'destructive', onPress: cancelTimer },
      ]);
      return;
    }
    stopTimer();
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.date}>{dateLabel(now)}</Text>

        {/* 今月の目標と進み具合 */}
        <View style={styles.goal}>
          <View style={styles.goalHead}>
            <Text style={styles.goalLabel}>今月の積み上げ</Text>
            <Text style={styles.goalTarget}>目標 {data.targetHours}時間</Text>
          </View>
          <Text style={styles.goalValue}>{durationText(monthMs)}</Text>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${plan.ratio * 100}%` }, plan.ratio >= 1 && styles.barDone]} />
          </View>
          <Text style={styles.goalNote}>
            {plan.leftMs === 0
              ? '今月の目標を達成しました!'
              : `あと${durationText(plan.leftMs)}(残り${plan.daysLeft}日・1日${durationText(plan.perDayMs)}ずつ)`}
          </Text>
        </View>

        {/* タイマー(黒板) */}
        <View style={styles.board}>
          <Text style={styles.boardSubject}>{running ? `${running.subject} を勉強中` : subject ? `${subject} を始める` : '科目を追加してください'}</Text>
          <Text style={styles.clock}>{stopwatchText(running ? now - running.start : 0)}</Text>
        </View>

        {/* 科目を選ぶ(計測中は変えられない) */}
        <View style={styles.chips}>
          {data.subjects.map((name) => {
            const selected = name === subject;
            return (
              <Pressable
                key={name}
                onPress={() => setPicked(name)}
                disabled={!!running}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: !!running }}
                style={[styles.chip, selected && styles.chipSelected, !!running && !selected && styles.chipDim]}>
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{name}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* 始める・終えるボタン */}
        <Pressable
          onPress={running ? onStop : onStart}
          disabled={!running && !subject}
          accessibilityRole="button"
          style={({ pressed }) => [styles.main, running && styles.mainStop, pressed && styles.pressed]}>
          <Text style={[styles.mainText, running && styles.mainTextStop]}>{running ? '終える' : '始める'}</Text>
        </Pressable>

        {/* 今日の合計と、科目ごとの内訳 */}
        <View style={styles.todayHead}>
          <Text style={styles.heading}>今日</Text>
          <Text style={styles.todayTotal}>{durationText(totalMs(today))}</Text>
        </View>
        {today.length === 0 ? (
          <Text style={styles.empty}>まだ勉強していません。科目を選んで「始める」を押しましょう。</Text>
        ) : (
          bySubject(today).map((row) => (
            <View key={row.subject} style={styles.row}>
              <Text style={styles.rowSubject}>{row.subject}</Text>
              <Text style={styles.rowTime}>{durationText(row.ms)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---- 見た目 ----
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.paper },
  container: { padding: 20, paddingBottom: BottomTabInset + 32, gap: 16 },
  date: { fontSize: 15, fontWeight: '700', color: T.sub },

  goal: { backgroundColor: T.white, borderRadius: 20, padding: 18, gap: 6 },
  goalHead: { flexDirection: 'row', justifyContent: 'space-between' },
  goalLabel: { fontSize: 14, fontWeight: '700', color: T.ink },
  goalTarget: { fontSize: 14, color: T.sub },
  goalValue: { fontSize: 30, fontWeight: '800', color: T.board },
  bar: { height: 10, borderRadius: 5, backgroundColor: T.boardSoft, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 5, backgroundColor: T.board },
  barDone: { backgroundColor: T.accent },
  goalNote: { fontSize: 13, color: T.sub },

  board: {
    backgroundColor: T.board,
    borderRadius: 24,
    borderWidth: 6,
    borderColor: '#8a6a45', // 黒板の木の枠
    paddingVertical: 28,
    alignItems: 'center',
    gap: 6,
  },
  boardSubject: { fontSize: 16, fontWeight: '700', color: T.boardSoft },
  clock: {
    fontSize: 58,
    fontWeight: '700',
    color: T.chalk,
    fontVariant: ['tabular-nums'], // 数字の幅をそろえて、秒が変わっても文字がずれない
  },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: T.board,
    backgroundColor: T.white,
  },
  chipSelected: { backgroundColor: T.board },
  chipDim: { opacity: 0.35 },
  chipText: { fontSize: 15, fontWeight: '700', color: T.board },
  chipTextSelected: { color: T.chalk },

  main: { backgroundColor: T.board, borderRadius: 18, paddingVertical: 20, alignItems: 'center' },
  mainStop: { backgroundColor: T.white, borderWidth: 3, borderColor: T.board },
  mainText: { fontSize: 20, fontWeight: '800', color: T.chalk },
  mainTextStop: { color: T.board },
  pressed: { opacity: 0.7 },

  todayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8 },
  heading: { fontSize: 18, fontWeight: '800', color: T.ink },
  todayTotal: { fontSize: 18, fontWeight: '800', color: T.board },
  empty: { fontSize: 14, color: T.sub, lineHeight: 22 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: T.white,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  rowSubject: { fontSize: 16, color: T.ink },
  rowTime: { fontSize: 16, fontWeight: '700', color: T.ink, fontVariant: ['tabular-nums'] },
});
