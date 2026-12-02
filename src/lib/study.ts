// =========================================================
// study.ts … 勉強の記録を「保存する・読み出す・計算する」ところ
// 画面(src/app の中)からはここの関数を呼ぶだけにして、
// 保存のしかたや計算の中身は、このファイルにまとめておく。
// (キザミの punches.ts と同じ考え方)
// =========================================================

import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

// ---------- 1. データの形(TypeScript の型) ----------

// 勉強1回分の記録
export type Session = {
  id: string;      // 1件ごとの番号(消すときに使う)
  subject: string; // 科目
  start: number;   // 始めた時刻(Date.now() の値)
  end: number;     // 終えた時刻
};

// アプリ全体で保存するもの
export type StudyData = {
  sessions: Session[];
  subjects: string[];                               // 科目の一覧
  targetHours: number;                              // 1か月の目標時間
  running: { subject: string; start: number } | null; // 計測中なら、その科目と開始時刻
};

const STORAGE_KEY = 'tsumiage.data';

const DEFAULT_DATA: StudyData = {
  sessions: [],
  subjects: ['基本情報', '大学の授業', 'プログラミング'],
  targetHours: 70,
  running: null,
};


// ---------- 2. 保存する・読み出す ----------
// アプリを開いたときに、スマホの中に保存してある記録を読み込む
// (計測中にアプリを閉じても、開始時刻が残っているので続きから数えられる)
let data: StudyData = { ...DEFAULT_DATA, ...JSON.parse(Storage.getItemSync(STORAGE_KEY) ?? '{}') };

// 記録が変わったときに知らせる相手(画面)のリスト
const listeners = new Set<() => void>();

function save(next: StudyData) {
  data = next;
  Storage.setItemSync(STORAGE_KEY, JSON.stringify(data)); // スマホの中に保存
  listeners.forEach((listener) => listener());          // 画面に「変わったよ」と知らせる
}

// 画面から使う:保存しているデータを受け取り、変わったら自動で画面を書き直す
export function useStudy(): StudyData {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => data,
  );
}


// ---------- 3. タイマーの操作 ----------
export function startTimer(subject: string) {
  if (data.running) return; // すでに計測中なら何もしない
  save({ ...data, running: { subject, start: Date.now() } });
}

// 終了:計測中の時間を1件の記録にする(1分未満は、押し間違いとみなして残さない)
export function stopTimer() {
  if (!data.running) return;
  const end = Date.now();
  const { subject, start } = data.running;
  const sessions =
    end - start >= 60_000
      ? [...data.sessions, { id: String(start), subject, start, end }]
      : data.sessions;
  save({ ...data, sessions, running: null });
}

export function cancelTimer() {
  save({ ...data, running: null });
}

export function deleteSession(id: string) {
  save({ ...data, sessions: data.sessions.filter((s) => s.id !== id) });
}

export function clearSessions() {
  save({ ...data, sessions: [], running: null });
}


// ---------- 4. 設定(科目・目標) ----------
export function addSubject(name: string) {
  const trimmed = name.trim();
  if (!trimmed || data.subjects.includes(trimmed)) return false;
  save({ ...data, subjects: [...data.subjects, trimmed] });
  return true;
}

// 科目を消しても、これまでの記録は残す(記録の中の科目名はそのまま)
export function removeSubject(name: string) {
  save({ ...data, subjects: data.subjects.filter((s) => s !== name) });
}

export function setTargetHours(hours: number) {
  save({ ...data, targetHours: Math.min(300, Math.max(1, hours)) });
}


// ---------- 5. 日付と時間の表し方 ----------
const pad = (n: number) => String(n).padStart(2, '0');

// "2026-12-02" の形(日ごとにまとめる目印)。先頭7文字 "2026-12" は月の目印になる
export function dayKey(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function monthKey(time: number): string {
  return dayKey(time).slice(0, 7);
}

// "09:05" の形
export function clockText(time: number): string {
  const d = new Date(time);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

// "12月2日(水)" の形
export function dateLabel(time: number): string {
  const d = new Date(time);
  return `${d.getMonth() + 1}月${d.getDate()}日(${WEEKDAYS[d.getDay()]})`;
}

// ミリ秒 → "1時間30分" の形
export function durationText(ms: number): string {
  const totalMinutes = Math.floor(Math.max(0, ms) / 60000); // マイナスにならないようにする
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return h > 0 ? `${h}時間${m}分` : `${m}分`;
}

// ミリ秒 → "01:23:45" の形(タイマーの表示用)
export function stopwatchText(ms: number): string {
  const s = Math.floor(Math.max(0, ms) / 1000); // マイナスにならないようにする
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}


// ---------- 6. 集計 ----------
const length = (s: Session) => s.end - s.start;

// 条件に合う記録の合計時間
export function totalMs(sessions: Session[]): number {
  return sessions.reduce((sum, s) => sum + length(s), 0);
}

// 計測中の分も「今の時刻で終わった記録」として足すための一覧
export function withRunning(d: StudyData, now: number): Session[] {
  if (!d.running) return d.sessions;
  // 画面の「今」が開始時刻より少し前のことがあるので、終わりは開始時刻より前にしない
  const end = Math.max(now, d.running.start);
  return [...d.sessions, { id: 'running', subject: d.running.subject, start: d.running.start, end }];
}

// 科目ごとの合計(多い順)
export function bySubject(sessions: Session[]): { subject: string; ms: number }[] {
  const map = new Map<string, number>();
  for (const s of sessions) map.set(s.subject, (map.get(s.subject) ?? 0) + length(s));
  return [...map.entries()]
    .map(([subject, ms]) => ({ subject, ms }))
    .sort((a, b) => b.ms - a.ms);
}

// 日ごとにまとめる(新しい日が上、1日の中は新しい記録が上)
export type Day = { key: string; date: number; sessions: Session[]; ms: number };

export function groupByDay(sessions: Session[]): Day[] {
  const map = new Map<string, Session[]>();
  for (const s of [...sessions].sort((a, b) => b.start - a.start)) {
    const key = dayKey(s.start);
    map.set(key, [...(map.get(key) ?? []), s]);
  }
  return [...map.entries()].map(([key, list]) => ({
    key,
    date: list[0].start,
    sessions: list,
    ms: totalMs(list),
  }));
}

// 今月の目標まで、残りの日数で1日あたり何分やればいいか
export function monthPlan(monthMs: number, targetHours: number, now: number) {
  const d = new Date(now);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const daysLeft = lastDay - d.getDate() + 1; // 今日も含める
  const leftMs = Math.max(0, targetHours * 3600_000 - monthMs);
  return {
    ratio: Math.min(1, Math.max(0, monthMs / (targetHours * 3600_000))),
    leftMs,
    daysLeft,
    perDayMs: leftMs / daysLeft,
  };
}
