import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { Screen } from '@/layout/screen';
import { Layout, fit, rs } from '@/layout/metrics';
import { useContentWidth } from '@/layout/window';

import { CheckBurst, Enter, useMotionReduced } from '@/components/preview-motion';
import { Action, AreaChip, C, Chip, Copy, Header, Icon, IconButton, Page, Sheet, Tile, Toggle, goBack, s, type IconName } from '@/components/preview-ui';
import { Typography } from '@/constants/theme';
import { localDate } from '@/data/dates';
import { breakDuration, breakLength, clock, focusLength, type FocusSession, type FocusTarget } from '@/data/focus-session';
import { usePreview } from '@/data/preview-state';
import { taskCategories } from '@/data/today-preview';

const presets = [15, 25, 45, 60];
const midnight = '#141127';
const orb = require('@/assets/images/focus-orb.svg');

export function FocusSetupScreen() {
  const { taskId, goalId } = useLocalSearchParams<{ taskId?: string; goalId?: string }>();
  const { state, setState, sync } = usePreview();
  const [minutes, setMinutes] = useState(25);
  const [choosing, setChoosing] = useState(false);
  const [offerBreak, setOfferBreak] = useState(true);
  const [targetTask, setTargetTask] = useState(taskId);
  const busy = useRef(false);
  const task = state.tasks.find((item) => item.id === targetTask);
  const goal = state.goals.find((item) => item.id === goalId);
  const candidates = state.tasks.filter((item) => !item.done && (!goal || goal.taskIds.includes(item.id)));
  const current = state.session;
  const active = !!current && current.phase !== 'complete';
  const target: FocusTarget = active ? current.target : {
    title: task?.title ?? goal?.title ?? 'Deep work session',
    area: task?.category ?? goal?.area ?? 'Personal',
    taskId: task?.id, goalId: goal?.id,
  };

  function start() {
    if (busy.current) return;
    busy.current = true;
    if (!active) {
      const now = Date.now();
      setState((preview) => ({
        ...preview,
        session: { id: `focus-${now}`, target, durationMs: minutes * 60_000, offerBreak, focusedMs: 0, breakMs: 0, phase: 'running', since: now, logged: false, controller: sync.deviceId },
      }));
    }
    router.replace('/focus/session');
  }

  return (
    <Sheet onClose={() => goBack()} footer={<View style={s.row}>
        <Action mode="secondary" label="Cancel" style={s.flex} onPress={() => goBack()} />
        <Action label={active ? 'Resume session' : 'Start focus'} icon="play-arrow" filled style={s.flex} onPress={start} />
      </View>}>
      <Tile icon="timer" tint={C.sunTint} color={C.sunInk} size={54} />
      <Copy kind="title" header>{active ? 'Resume your session' : 'Start focus'}</Copy>
      <View style={[s.card, s.row, { backgroundColor: C.violetTint }]}>
        <View style={[s.flex, s.tight]}><Copy kind="label">{target.title}</Copy><AreaChip area={target.area} white /></View>
        {!active && candidates.length > 0 && <Action mode="text" label={choosing ? 'Done' : 'Change'} onPress={() => setChoosing(!choosing)} />}
      </View>
      {choosing && !active && (
        <View style={s.stack}>
          {candidates.map((item) => <Action key={item.id} label={item.title} mode={item.id === targetTask ? 'primary' : 'secondary'} onPress={() => {
            setTargetTask(item.id);
            setChoosing(false);
          }} />)}
        </View>
      )}
      {!active && (
        <>
          <View style={s.stack}>
            <Copy kind="label">Length</Copy>
            <View style={styles.presets}>
              {presets.map((duration) => (
                <Pressable key={duration} accessibilityRole="button" accessibilityLabel={`${duration} minutes`} accessibilityState={{ selected: minutes === duration }}
                  style={({ pressed }) => [styles.preset, minutes === duration && styles.selected, pressed && s.pressed]} onPress={() => setMinutes(duration)}>
                  <Copy kind="mono" color={minutes === duration ? C.surface : C.ink}>{duration} min</Copy>
                  {duration === 25 && <Chip label="Suggested" tint={C.sunTint} color={C.sunInk} />}
                </Pressable>
              ))}
            </View>
            <View style={s.row}>
              <IconButton icon="remove" label="Decrease 5 minutes" onPress={() => setMinutes((n) => Math.max(5, n - 5))} />
              <Copy kind="number" style={[s.flex, s.center]}>{minutes} min</Copy>
              <IconButton icon="add" label="Increase 5 minutes" onPress={() => setMinutes((n) => Math.min(120, n + 5))} />
            </View>
          </View>
          <View style={[s.inset, s.row]}>
            <View style={[s.flex, s.tight]}>
              <Copy kind="label">Break after</Copy>
              <Copy kind="caption" color={C.mutedInk}>Offer a 5 min break when you finish</Copy>
            </View>
            <Toggle label="Break after" value={offerBreak} onChange={setOfferBreak} />
          </View>
        </>
      )}
    </Sheet>
  );
}

function useFocusClock() {
  const [now, setNow] = useState(Date.now);
  useFocusEffect(useCallback(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const interval = setInterval(refresh, 1000);
    const lifecycle = AppState.addEventListener('change', (status) => { if (status === 'active') refresh(); });
    return () => { clearInterval(interval); lifecycle.remove(); };
  }, []));
  return [now, setNow] as const;
}

export function FocusRunningScreen() {
  const { state, setState, sync } = usePreview();
  const [now, setNow] = useFocusClock();
  const { window, width } = useContentWidth();
  const landscape = window.isLandscape && width >= 480;
  const dialWidth = landscape ? Math.min(width, Layout.contentMaxWidth - 2 * Layout.margin[window.sizeClass]) * 0.45 : width;
  const dialSize = Math.min(dialWidth || 160, fit(window.height * 0.35, { min: 144, max: 292 }));
  const session = state.session;
  const controls = !sync.enabled || !session?.controller || session.controller === sync.deviceId;
  const [takeoverError, setTakeoverError] = useState(false);
  const inBreak = session?.phase === 'break';
  const isPaused = session?.phase === 'paused';
  const done = session?.phase === 'complete';
  const focused = session ? focusLength(session, now) : 0;
  const breaks = session ? breakLength(session, now) : 0;
  const remaining = session ? session.durationMs - focused : 0;
  const breakRemaining = session ? Math.max(0, breakDuration - (now - session.since)) : 0;

  const change = useCallback((phase: FocusSession['phase']) => {
    if (!controls) return;
    const at = Date.now();
    setNow(at);
    setState((current) => {
      const currentSession = current.session;
      if (!currentSession || currentSession.id !== session?.id || currentSession.controller !== session.controller) return current;
      const nextFocused = focusLength(currentSession, at);
      const nextBreak = breakLength(currentSession, at);
      const log = phase === 'complete' && !currentSession.logged;
      const focusDate = localDate(new Date(at));
      return {
        ...current,
        session: {
          ...currentSession, controller: sync.deviceId, phase, since: at, focusedMs: nextFocused, breakMs: nextBreak, logged: currentSession.logged || log,
        },
        focusTodayMs: log ? (current.focusDate === focusDate ? current.focusTodayMs : 0) + nextFocused : current.focusTodayMs,
        focusDate: log ? focusDate : current.focusDate,
        goals: log && currentSession.target.goalId ? current.goals.map((goal) => goal.id === currentSession.target.goalId
          ? { ...goal, focusedMs: (goal.focusedMs ?? 0) + nextFocused } : goal) : current.goals,
      };
    });
  }, [controls, session, setNow, setState, sync.deviceId]);

  useEffect(() => {
    if (!session) return;
    if (done) router.replace('/focus/complete');
    else if (inBreak && breakRemaining <= 0) change(remaining <= 0 ? 'complete' : 'running');
    else if (!inBreak && !isPaused && remaining <= 0) change('complete');
  }, [breakRemaining, change, done, inBreak, isPaused, remaining, session]);

  if (!session) return <Page><Header title="No focus session" /><Action label="Start focus" onPress={() => router.replace('/focus/setup')} /></Page>;

  function resume() {
    change(remaining <= 0 ? 'complete' : 'running');
  }

  const dial = (
    <View style={styles.ringArea}>
      <FocusRing size={dialSize}
        ratio={inBreak ? 1 - breakRemaining / breakDuration : focused / Math.max(1, session.durationMs)}
        time={clock(inBreak ? breakRemaining : remaining, true)}
        paused={isPaused} inBreak={inBreak}
      />
    </View>
  );

  return (
    <Screen style={styles.dark} contentStyle={styles.focusPage}>
      <StatusBar style="light" />
      <View style={[styles.focusLayout, landscape && styles.landscape]}>
        {landscape && dial}
        <View style={[styles.focusDetails, landscape && s.flex]}>
          <View style={styles.focusHeader}>
            <View style={styles.minimize}><IconButton icon="keyboard-arrow-down" tone="dark" label="Minimize focus timer" onPress={() => goBack()} /></View>
            <Copy kind="heading" header color={C.surface} style={s.center}>{session.target.title}</Copy>
            <View style={s.row}>
              <Chip label={session.target.area} tint="#302B55" color={C.surface} dot={taskCategories[session.target.area].dot} />
            </View>
          </View>
          {!landscape && dial}
          {inBreak ? (
            <Copy kind="mono" color={C.mutedOnDark} style={s.center}>{remaining > 0 ? 'Back to focus in' : 'Session ends in'} {Math.ceil(breakRemaining / 60_000)} min</Copy>
          ) : (
            <View style={styles.statsCenter}>
              <Chip label={`Focused ${clock(focused)}`} color={C.surface} tint="#302B55" mono />
              <Chip label={`Breaks ${clock(breaks)}`} color={C.surface} tint="#302B55" mono />
            </View>
          )}
          {!controls ? (
            <View style={styles.darkFooter}>
              <Action label="Take over on this phone" mode="dark-secondary"
                onPress={() => { setTakeoverError(false); void sync.takeOverTimer().catch(() => setTakeoverError(true)); }} />
              {takeoverError && <Copy color={C.surface}>Connect to the internet and try again.</Copy>}
            </View>
          ) : inBreak ? (
            <View style={[s.row, styles.darkFooter]}>
              <Action label="Skip break" mode="dark-secondary" style={s.flex} onPress={resume} />
              <Action label={remaining <= 0 ? 'Finish session' : 'Resume focus'} icon="play-arrow" filled mode="sun" style={s.flex} onPress={resume} />
            </View>
          ) : (
            <View style={[styles.controls, styles.darkFooter]}>
              <FocusControl icon="stop" filled label="End" onPress={() => change('complete')} />
              <FocusControl icon={isPaused ? 'play-arrow' : 'pause'} filled label={isPaused ? 'Resume' : 'Pause'} primary onPress={() => change(isPaused ? 'running' : 'paused')} />
              <FocusControl icon="coffee" label="Break" onPress={() => change('break')} />
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}

function FocusControl({ label, icon, filled, primary, onPress }: { label: string; icon: IconName; filled?: boolean; primary?: boolean; onPress: () => void }) {
  return (
    <View style={styles.control}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
        style={({ pressed }) => [styles.controlIcon, primary && styles.controlPrimary, pressed && s.pressed]}>
        <Icon name={icon} filled={filled} color={primary ? C.ink : C.surface} size={primary ? 29 : 24} />
      </Pressable>
      <Copy kind="caption" color={C.mutedOnDark}>{label}</Copy>
    </View>
  );
}

function FocusRing({ size, ratio, time, paused, inBreak }: { size: number; ratio: number; time: string; paused: boolean; inBreak: boolean }) {
  const reduced = useMotionReduced();
  const scale = useSharedValue(1);
  const brightness = useSharedValue(1);
  const active = Math.round(Math.min(1, Math.max(0, ratio)) * 60);
  useEffect(() => {
    brightness.value = reduced ? (paused ? 0.6 : 1) : withTiming(paused ? 0.6 : 1, { duration: 140 });
    scale.value = 1;
    if (!reduced && !paused) {
      scale.value = withRepeat(withTiming(inBreak ? 1.055 : 1.04, {
        duration: 3000, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System,
      }), -1, true);
    }
    return () => { scale.value = 1; };
  }, [brightness, inBreak, paused, reduced, scale]);
  const breathing = useAnimatedStyle(() => ({ opacity: brightness.value, transform: [{ scale: scale.value }] }));

  return (
    <View style={[styles.ring, { width: size, height: size }]}>
      {Array.from({ length: 60 }, (_, index) => (
        <View key={index} pointerEvents="none" style={[styles.hand, {
          transform: [{ rotate: `${index * 6 + 3}deg` }], height: size,
        }]}>
          <View style={[styles.tick, { height: index % 5 === 0 ? 16 : 11, backgroundColor: index < active ? inBreak ? '#7D73FC' : C.sun : inBreak ? '#423983' : '#59516B' }]} />
        </View>
      ))}
      <Animated.View style={[styles.orb, { width: size * 0.77, height: size * 0.77, borderRadius: size }, breathing]}>
        <Image accessible={false} source={orb} contentFit="contain" tintColor={inBreak ? C.violet : undefined} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View style={styles.digits} accessible accessibilityLabel={`${inBreak ? 'Break time' : paused ? 'Paused' : 'Focus time'} remaining ${time}`}>
        {inBreak && <Copy kind="label" color={C.surface}>Break</Copy>}
        <Copy maxFontSizeMultiplier={Layout.fontScale.display} color={C.surface} style={[Typography.timer, { fontSize: size * (time.length > 5 ? 0.19 : 0.23), lineHeight: size * 0.29 }]}>{time}</Copy>
        {!inBreak && <Copy kind="caption" color={C.surface}>{paused ? 'Paused' : 'remaining'}</Copy>}
      </View>
    </View>
  );
}

export function FocusCompleteScreen() {
  const { state, setState } = usePreview();
  const session = state.session;
  const reduced = useMotionReduced();
  const todayMs = state.focusDate === localDate() ? state.focusTodayMs : 0;
  const [shown, setShown] = useState(reduced ? Math.floor((session?.focusedMs ?? 0) / 60_000) : 0);
  const minutes = Math.floor((session?.focusedMs ?? 0) / 60_000);
  useEffect(() => {
    if (reduced || !minutes) return;
    const from = Date.now();
    const id = setInterval(() => {
      const ratio = Math.min(1, (Date.now() - from) / 500);
      setShown(Math.round(minutes * ratio));
      if (ratio === 1) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [minutes, reduced]);

  if (!session || session.phase !== 'complete') return <Page><Header title="Focus complete" /><Copy>Finish a session to see your summary.</Copy></Page>;

  function mark() {
    setState((current) => ({
      ...current, tasks: current.tasks.map((task) => task.id === session?.target.taskId ? { ...task, done: true } : task),
    }));
    router.dismissTo('/today');
  }

  return (
    <Page contentStyle={styles.completeContent}>
      <View style={styles.close}><IconButton label="Close" icon="close" onPress={() => goBack()} /></View>
      <Enter style={styles.completeHero}>
        <CompletionBadge />
        <Copy kind="hero" header style={s.center}>{minutes === 0 ? 'A moment of deep work' : `${reduced ? minutes : shown} ${minutes === 1 ? 'minute' : 'minutes'} of deep work`}</Copy>
        <Copy color={C.mutedInk} style={s.center}>{session.target.title}</Copy>
      </Enter>
      <Enter index={2} style={[s.card, styles.metrics]}>
        <Metric icon="timer" time={clock(session.focusedMs)} label="Focused" tint={C.violetTint} />
        <Metric icon="coffee" time={clock(session.breakMs)} label="Breaks" tint={C.sunTint} />
        <Metric icon="calendar-today" time={`${Math.floor(todayMs / 3_600_000)} h ${Math.floor(todayMs / 60_000) % 60} min`} label="Today" tint="#D8EAFE" />
      </Enter>
      <View style={s.stack}>
        <Copy kind="section" style={s.center}>{session.target.taskId ? 'Is the task finished?' : 'Your session is complete'}</Copy>
        <Action icon="check" label={session.target.taskId ? 'Mark task complete' : 'Done'} onPress={mark} />
        {session.target.taskId && <Action label="Not yet, keep it open" mode="secondary" onPress={() => router.dismissTo('/today')} />}
        <Action label="Start another session" mode="text" onPress={() => router.replace({
          pathname: '/focus/setup', params: { taskId: session.target.taskId, goalId: session.target.goalId },
        })} />
        {session.offerBreak && session.breakMs === 0 && session.focusedMs >= session.durationMs && (
          <Action label="Take a 5-minute break" mode="text" onPress={() => {
            setState((current) => ({ ...current, session: { ...session, phase: 'break', since: Date.now() } }));
            router.replace('/focus/session');
          }} />
        )}
      </View>
    </Page>
  );
}

function CompletionBadge() {
  const { window } = useContentWidth();
  const size = Math.min(rs(132, window.width), Math.max(72, window.height * 0.24));
  const reduced = useMotionReduced();
  const progress = useSharedValue(reduced ? 1 : 0);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    progress.set(reduced ? 1 : withTiming(1, { duration: 500 }));
    if (reduced) return;
    const burst = setTimeout(() => setCelebrate(true), 480);
    return () => clearTimeout(burst);
  }, [progress, reduced]);
  const reveal = useAnimatedStyle(() => ({ opacity: progress.get(), transform: [{ scale: .94 + progress.get() * .06 }] }));
  return (
    <View style={[styles.badge, { width: size }]} accessible={false} aria-hidden>
      <Animated.View style={[StyleSheet.absoluteFill, styles.badgeRing, reveal]}>
        <View style={StyleSheet.absoluteFill}>
          <Icon name="logomark" size={size} />
        </View>
        <View style={[styles.badgeCore, { width: size * 0.52 }]}><Icon name="check" size={size * 0.4} /></View>
      </Animated.View>
      <CheckBurst active={celebrate} />
    </View>
  );
}

function Metric({ icon, time, label, tint }: { icon: IconName; time: string; label: string; tint: string }) {
  return (
    <View style={styles.stat}>
      <Tile icon={icon} size={36} tint={tint} color={C.ink} />
      <Copy kind="mono" style={s.center}>{time}</Copy>
      <Copy kind="caption" color={C.mutedInk}>{label}</Copy>
    </View>
  );
}

const styles = StyleSheet.create({
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  preset: { flex: 1, minWidth: 63, minHeight: 57, borderRadius: 16, backgroundColor: C.mutedSurface, alignItems: 'center', justifyContent: 'center', padding: 5, gap: 2 },
  selected: { backgroundColor: C.ink },
  dark: { flex: 1, backgroundColor: midnight },
  focusPage: { paddingTop: 20 },
  focusLayout: { flexGrow: 1, gap: 16 },
  landscape: { flexDirection: 'row', alignItems: 'center' },
  focusDetails: { flexGrow: 1, minWidth: 0, justifyContent: 'space-between', gap: 12 },
  focusHeader: { alignItems: 'center', gap: 6 },
  minimize: { alignSelf: 'flex-start' },
  ringArea: { alignItems: 'center' },
  ring: { alignItems: 'center', justifyContent: 'center' },
  hand: { position: 'absolute', width: 2.5, alignItems: 'center' },
  tick: { width: 2.5, borderRadius: 2 },
  orb: { overflow: 'hidden', backgroundColor: C.violet },
  digits: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  statsCenter: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  darkFooter: { paddingVertical: 8 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'center', gap: 22 },
  control: { alignItems: 'center', gap: 7, minWidth: 56 },
  controlIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#302B55', alignItems: 'center', justifyContent: 'center' },
  controlPrimary: { width: 76, height: 76, borderRadius: 38, backgroundColor: C.sun },
  completeContent: { gap: 23 },
  close: { alignItems: 'flex-end' },
  completeHero: { alignItems: 'center', gap: 9, paddingHorizontal: 12 },
  badge: { aspectRatio: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  badgeRing: { alignItems: 'center', justifyContent: 'center' },
  badgeCore: { aspectRatio: 1, borderRadius: 999, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', justifyContent: 'space-between' },
  stat: { flex: 1, minWidth: 72, alignItems: 'center', gap: 5 },
});
