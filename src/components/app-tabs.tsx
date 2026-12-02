import { NativeTabs } from 'expo-router/native-tabs';

import { T } from '@/constants/tsumiage';

// 画面下のタブ。name は src/app の中のファイル名(index.tsx → "index" など)
// アイコンは iPhone に入っている SF Symbols の名前で指定する
export default function AppTabs() {
  return (
    <NativeTabs
      backgroundColor={T.white}
      indicatorColor={T.boardSoft}
      labelStyle={{ selected: { color: T.board } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>タイマー</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="timer" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Label>記録</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.bar" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>設定</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="gearshape" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
