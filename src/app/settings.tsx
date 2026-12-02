// =========================================================
// 設定の画面(タブの3つ目)
// 1か月の目標時間と、科目の追加・削除
// =========================================================

import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset } from '@/constants/theme';
import { T } from '@/constants/tsumiage';
import { addSubject, clearSessions, removeSubject, setTargetHours, useStudy } from '@/lib/study';

export default function SettingsScreen() {
  const data = useStudy();
  const [name, setName] = useState(''); // 入力中の新しい科目名

  function onAdd() {
    if (addSubject(name)) {
      setName('');
    } else if (name.trim()) {
      Alert.alert('同じ名前の科目があります');
    }
  }

  function confirmRemove(subject: string) {
    Alert.alert(`「${subject}」を消しますか?`, 'これまでの記録は消えずに残ります。', [
      { text: 'やめる', style: 'cancel' },
      { text: '消す', style: 'destructive', onPress: () => removeSubject(subject) },
    ]);
  }

  function confirmClear() {
    Alert.alert('記録をすべて消しますか?', '消した記録は元に戻せません。科目と目標は残ります。', [
      { text: 'やめる', style: 'cancel' },
      { text: '消す', style: 'destructive', onPress: clearSessions },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* 1か月の目標時間 */}
        <Text style={styles.heading}>1か月の目標</Text>
        <View style={styles.card}>
          <View style={styles.stepper}>
            <StepButton label="−5" onPress={() => setTargetHours(data.targetHours - 5)} />
            <StepButton label="−1" onPress={() => setTargetHours(data.targetHours - 1)} />
            <Text style={styles.target}>{data.targetHours}時間</Text>
            <StepButton label="+1" onPress={() => setTargetHours(data.targetHours + 1)} />
            <StepButton label="+5" onPress={() => setTargetHours(data.targetHours + 5)} />
          </View>
          <Text style={styles.note}>1日あたり 約{Math.round((data.targetHours * 60) / 30)}分(30日で割った目安)</Text>
        </View>

        {/* 科目 */}
        <Text style={styles.heading}>科目</Text>
        <View style={styles.card}>
          {data.subjects.map((subject) => (
            <View key={subject} style={styles.subjectRow}>
              <Text style={styles.subjectName}>{subject}</Text>
              <Pressable onPress={() => confirmRemove(subject)} accessibilityRole="button" hitSlop={8}>
                <Text style={styles.remove}>消す</Text>
              </Pressable>
            </View>
          ))}
          <View style={styles.addRow}>
            <TextInput
              value={name}
              onChangeText={setName}
              onSubmitEditing={onAdd}
              placeholder="新しい科目(例:応用情報)"
              placeholderTextColor={T.sub}
              returnKeyType="done"
              style={styles.input}
            />
            <Pressable
              onPress={onAdd}
              disabled={!name.trim()}
              accessibilityRole="button"
              style={[styles.add, !name.trim() && styles.addDisabled]}>
              <Text style={styles.addText}>追加</Text>
            </Pressable>
          </View>
        </View>

        {/* 記録を全部消す */}
        <Pressable onPress={confirmClear} accessibilityRole="button" style={styles.clear}>
          <Text style={styles.clearText}>記録をすべて消す</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

// 目標時間を増やす・減らす小さいボタン
function StepButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.step, pressed && { opacity: 0.6 }]}>
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.paper },
  container: { padding: 20, paddingBottom: BottomTabInset + 32, gap: 10 },
  heading: { fontSize: 18, fontWeight: '800', color: T.ink, marginTop: 8 },
  card: { backgroundColor: T.white, borderRadius: 16, padding: 16, gap: 10 },

  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  step: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: T.boardSoft,
    minWidth: 44,
    alignItems: 'center',
  },
  stepText: { fontSize: 15, fontWeight: '800', color: T.board },
  target: { flex: 1, textAlign: 'center', fontSize: 24, fontWeight: '800', color: T.board },
  note: { fontSize: 13, color: T.sub, textAlign: 'center' },

  subjectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: T.line,
  },
  subjectName: { fontSize: 16, color: T.ink },
  remove: { fontSize: 14, fontWeight: '700', color: T.danger },

  addRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: T.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: T.ink,
  },
  add: { backgroundColor: T.board, borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  addDisabled: { opacity: 0.4 },
  addText: { fontSize: 15, fontWeight: '800', color: T.chalk },

  clear: { marginTop: 24, alignItems: 'center', paddingVertical: 14 },
  clearText: { fontSize: 15, fontWeight: '700', color: T.danger },
});
