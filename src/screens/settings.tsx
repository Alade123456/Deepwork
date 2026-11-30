import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Enter, useMotionReduced } from '@/components/preview-motion';
import { Action, C, Chip, Choice, Copy, Header, Icon, Notice, Page, Section, Sheet, Tile, Toggle, goBack, s, type IconName } from '@/components/preview-ui';
import type { AiMode } from '@/data/deep-work-preview';
import { usePreview } from '@/data/preview-state';
import { sourceLabel } from '@/lib/ai-output';
import { aiService, downloadModel, prepareAi, setForcePath, useAiDiagnostics } from '@/lib/ai-service';

function Row({ icon, title, value, children, onPress, danger }: {
  icon?: IconName; title: string; value?: string; children?: ReactNode; onPress?: () => void; danger?: boolean;
}) {
  const content = (
    <>
      {icon && <Icon name={icon} size={18} />}
      <Copy style={s.flex} color={danger ? '#851C3B' : C.ink}>{title}</Copy>
      {value && <Copy color={C.mutedInk} kind="caption">{value}</Copy>}
      {children}
      {onPress && <Icon name="chevron-right" color={C.mutedInk} size={18} />}
    </>
  );
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={styles.line}>{content}</Pressable>
    : <View style={styles.line}>{content}</View>;
}

const statusLabels = {
  UNKNOWN: 'Couldn’t check',
  UNAVAILABLE: 'Unavailable',
  DOWNLOADABLE: 'Ready to download',
  DOWNLOADING: 'Downloading',
  AVAILABLE: 'Available',
};

export function SettingsScreen() {
  const { account, state, signOut, clearData, sync, linkGuest, importGuest } = usePreview();
  const { status } = useAiDiagnostics();
  const [confirm, setConfirm] = useState<'delete' | 'signout' | 'export' | 'sync' | 'link' | 'import'>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reduced = useMotionReduced();
  const device = state.aiMode === 'device';
  const segment = useSharedValue(device ? 1 : 0);
  const [choiceWidth, setChoiceWidth] = useState(0);
  useEffect(() => {
    segment.value = reduced ? Number(device) : withTiming(Number(device), { duration: 180 });
  }, [device, reduced, segment]);
  const segmentStyle = useAnimatedStyle(() => ({ transform: [{ translateX: segment.value * choiceWidth }] }));
  const privacy = (mode?: AiMode) => router.push({ pathname: '/ai-privacy', params: { origin: 'settings', mode } });

  async function confirmAction() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (confirm === 'delete') await clearData();
      if (confirm === 'sync') await sync.configure(true);
      if (confirm === 'link') await linkGuest();
      if (confirm === 'import') await importGuest();
      if (confirm === 'signout') {
        await signOut();
        router.dismissTo('/today');
      }
      if (confirm === 'export') {
        await Share.share({ title: 'Deep Work workspace', message: JSON.stringify(state, null, 2) });
      }
      setConfirm(undefined);
    } catch {
      setError('The action could not finish. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page contentStyle={styles.content}>
      <Header title="Settings" />
      <View style={[s.card, s.row]}>
        <Tile icon="person" tint={C.sunTint} color={C.sunInk} />
        <View style={[s.flex, s.tight]}>
          <Copy kind="label">{account?.displayName || (account ? 'Google account' : 'Guest')}</Copy>
          <Copy color={C.mutedInk} kind="caption">Local workspace</Copy>
        </View>
        {account ? <Action label="Sign out" mode="secondary" onPress={() => setConfirm('signout')} />
          : <Action label="Sign in" mode="secondary" onPress={() => router.push('/entry')} />}
      </View>

      <Section title="AI">
        <View style={s.card}>
          <Copy kind="label">AI mode</Copy>
          <View style={styles.segment}>
            {!!state.aiMode && <Animated.View pointerEvents="none" style={[styles.segmentBg, { width: choiceWidth }, segmentStyle]} />}
            {(['hybrid', 'device'] as const).map((mode) => (
              <Pressable key={mode} accessibilityRole="button" accessibilityState={{ selected: state.aiMode === mode }} style={styles.segmentPress}
                onLayout={mode === 'hybrid' ? ({ nativeEvent }) => setChoiceWidth(nativeEvent.layout.width) : undefined}
                onPress={() => privacy(mode)}>
                <Copy kind="label" color={state.aiMode === mode ? C.surface : C.ink}>{mode === 'hybrid' ? 'Hybrid' : 'Device only'}</Copy>
              </Pressable>
            ))}
          </View>
          <Copy kind="caption" color={C.mutedInk}>Choose whether cloud fallback is allowed for AI requests.</Copy>
        </View>
        <View style={styles.group}>
          <Row icon="memory" title="AI diagnostics" value={status ? statusLabels[status.status] : 'Check status'} onPress={() => router.push('/ai-diagnostics')} />
          <Row icon="mobile" title="Model" value={status?.modelName ?? 'Check diagnostics'} />
          <Row icon="wifi" title="Connection" value={status ? (status.online ? 'Online' : 'Offline') : 'Unknown'} />
          <Row icon="shield" title="Privacy mode" value={state.aiMode === null ? 'Choose a mode' : device ? 'Device only' : 'Hybrid'} onPress={() => privacy()} />
        </View>
      </Section>

      <Section title="Sync and calendar">
        <View style={styles.group}>
          <Row icon="cloud" title="Cloud sync" value={sync.status}>
            <Toggle label="Cloud sync" value={sync.enabled} disabled={!sync.available || busy}
              onChange={(enabled) => {
                if (enabled) setConfirm('sync');
                else void sync.configure(false).catch(() => setError('Cloud sync could not be turned off. Try again.'));
              }} />
          </Row>
          {!account && sync.enabled && sync.status === 'Up to date' &&
            <Row title="Link guest workspace to Google" onPress={() => setConfirm('link')} />}
          {account && <Row title="Import guest workspace" onPress={() => setConfirm('import')} />}
          {sync.enabled && sync.status === 'Needs attention' &&
            <Row title="Retry cloud sync" onPress={sync.retry} />}
          {!confirm && !!error && <Copy>{error}</Copy>}
          <Row icon="calendar-month" title="Google Calendar" value="Unavailable in this release" />
        </View>
      </Section>

      <Section title="Your data">
        <View style={styles.group}>
          <Row title="Export my data" onPress={() => setConfirm('export')} />
          <Row title="Delete workspace data" danger onPress={() => setConfirm('delete')} />
        </View>
      </Section>

      {confirm && (
        <Notice title={confirm === 'import' ? 'Import guest data into this account?' : confirm === 'link' ? 'Link this workspace to Google?' : confirm === 'sync' ? 'Turn on cloud sync?' : confirm === 'delete' ? 'Clear this workspace?' : confirm === 'export' ? 'Share a copy of this workspace?' : 'Sign out of Google?'} danger={confirm === 'delete'}>
          <Copy>{confirm === 'import' ? 'Copy guest items and drafts from this phone into your Google workspace. Existing account items take priority.' : confirm === 'link' ? 'Link this guest workspace so you can open it on another phone. Choose a Google account you have not used with Deep Work.' : confirm === 'sync'
            ? 'Firebase will store your workspace, including raw notes, drafts, reflections, AI preferences and the active timer. Guests need Google sign-in to access their workspace on another phone.'
            : confirm === 'delete' ? 'Tasks, goals, habits, drafts and preferences in this local workspace will be erased.'
            : confirm === 'export' ? 'The export can include your private drafts. Choose where to send it.'
              : 'Your account workspace stays on this phone. You’ll return to your guest workspace.'}</Copy>
          <View style={s.row}>
            <Action label="Cancel" mode="text" style={s.flex} onPress={() => { setConfirm(undefined); setError(''); }} disabled={busy} />
            <Action label={confirm === 'import' ? 'Import guest data' : confirm === 'link' ? 'Link Google' : confirm === 'sync' ? 'Turn on sync' : confirm === 'delete' ? 'Clear data' : confirm === 'export' ? 'Share export' : 'Sign out'}
              style={s.flex} onPress={confirmAction} disabled={busy} />
          </View>
          {!!error && <Copy>{error}</Copy>}
        </Notice>
      )}
      <Copy style={s.center} kind="caption" color={C.mutedInk}>Deep Work 1.0</Copy>
    </Page>
  );
}

export function AiDiagnosticsScreen() {
  const { state } = usePreview();
  const { status, progress, requests, forcePath } = useAiDiagnostics();
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    void aiService.getStatus().catch(() => setError(true));
  }, []);
  const percentage = progress?.downloadedBytes && progress.totalBytes
    ? Math.min(100, Math.round(progress.downloadedBytes / progress.totalBytes * 100)) : undefined;
  const downloadStatus = progress?.status === 'DOWNLOADING' && status?.downloadStatus
    ? (percentage === undefined ? 'Downloading' : percentage + '%')
    : status?.downloadStatus && statusLabels[status.downloadStatus];
  const canForceCloud = state.aiMode === 'hybrid' && status?.cloudEnabled;

  async function refresh() {
    setChecking(true);
    setError(false);
    try {
      await prepareAi();
      await aiService.getStatus();
    } catch {
      setError(true);
    } finally {
      setChecking(false);
    }
  }

  return (
    <Page contentStyle={styles.content}>
      <Header title="AI diagnostics" />
      <Section title="On-device model">
        <View style={styles.group}>
          <Row title="Status" value={status ? statusLabels[status.status] : 'Unknown'} />
          <Row title="Selected option" value={status?.modelOption ?? 'Unavailable'} />
          <Row title="Model reported by SDK" value={status?.modelName ?? 'Unavailable'} />
          {downloadStatus && <Row title={'Model download · ' + status?.downloadOption} value={downloadStatus} />}
          <Row title="Firebase AI Logic" value={status?.aiSdk ?? 'Unavailable'} />
          <Row title="On-device SDK" value={status?.onDeviceSdk ?? 'Unavailable'} />
        </View>
        {status?.configured === false && <Notice title="Firebase configuration is missing"><Copy>Use a configured Android build to test AI.</Copy></Notice>}
        {(error || progress?.status === 'FAILED') && <Notice title="Model status or download was unavailable" danger />}
        <View style={s.wrap}>
          <Action label={checking ? 'Checking' : 'Refresh status'} mode="secondary" disabled={checking} onPress={refresh} />
          {status?.downloadStatus === 'DOWNLOADABLE' && status.online && progress?.status !== 'DOWNLOADING' &&
            <Action label="Download model" mode="secondary" onPress={() => { void downloadModel().catch(() => setError(true)); }} />}
        </View>
      </Section>
      <Section title="Active configuration">
        <View style={styles.group}>
          <Row title="Cloud model" value={status?.cloudModel} />
          <Row title="Cloud requests" value={status ? (status.cloudEnabled ? 'Enabled with consent' : 'Disabled') : 'Unknown'} />
          <Row title="Preferred local option" value={status?.preferredModelOption} />
          <Row title="Maximum attempts" value={status?.retryMax.toString()} />
        </View>
      </Section>
      <Section title="Force path">
        <View style={s.wrap}>
          <Choice label="Auto" selected={forcePath === 'auto'} onPress={() => setForcePath('auto')} />
          <Choice label="On device only" selected={forcePath === 'device'} onPress={() => setForcePath('device')} />
          {canForceCloud && <Choice label="Cloud only" selected={forcePath === 'cloud'} onPress={() => setForcePath('cloud')} />}
        </View>
        {!canForceCloud && <Copy kind="caption" color={C.mutedInk}>Cloud only requires the Hybrid privacy choice and enabled cloud AI.</Copy>}
      </Section>
      <Section title="Recent AI requests">
        {!requests.length && <Copy color={C.mutedInk}>No AI requests in this session.</Copy>}
        {requests.map((request, index) => (
          <View key={index} style={s.card}>
            {'source' in request ? (
              <>
                <Copy kind="label">{request.task} · {sourceLabel(request.source)}</Copy>
                <Copy kind="caption">{request.mode} · {Math.round(request.latencyMs)} ms{request.modelName ? ' · ' + request.modelName : ''}</Copy>
              </>
            ) : (
              <>
                <Copy kind="label">{request.task} · {request.errorCode}</Copy>
                <Copy kind="caption">{request.path} · {request.stage} · {Math.round(request.latencyMs)} ms</Copy>
              </>
            )}
          </View>
        ))}
      </Section>
    </Page>
  );
}

export function AiPrivacyScreen() {
  const { origin, mode } = useLocalSearchParams<{ origin?: string; mode?: AiMode }>();
  const { state, setState } = usePreview();
  const [choice, setChoice] = useState<AiMode>(mode === 'hybrid' || mode === 'device' ? mode : origin === 'today' ? 'hybrid' : state.aiMode ?? 'hybrid');

  function finish(selected: AiMode) {
    setForcePath('auto');
    setState((current) => ({
      ...current,
      aiMode: selected,
      brainResume: origin === 'brain',
    }));
    if (origin === 'coach') router.replace('/goal/coach');
    else if (origin === 'plan') router.replace('/plan');
    else goBack(origin === 'brain' ? '/brain-dump' : origin === 'habits' ? '/habits' : origin === 'settings' ? '/settings' : '/today');
  }

  return (
    <Sheet onClose={() => goBack(origin === 'coach' ? '/goals' : '/today')} footer={<View style={s.tight}>
        <Action label={choice === 'hybrid' ? 'Continue with Hybrid' : 'Continue with Device only'} onPress={() => finish(choice)} />
      <Action label={choice === 'hybrid' ? 'Use device only' : 'Use hybrid'} mode="text" onPress={() => finish(choice === 'hybrid' ? 'device' : 'hybrid')} />
      </View>}>
      <View style={styles.diagram}>
        <Tile icon="mobile" tint={C.sunTint} color={C.ink} size={60} />
        <Enter index={2} style={styles.dashed} />
        <Tile icon="cloud" tint={C.violetTint} color={C.violetInk} size={56} />
      </View>
      <View style={s.tight}>
        <Copy kind="title" header>AI starts on your phone</Copy>
        <Copy color={C.mutedInk}>Choose how Deep Work handles AI requests. Manual tools work in either mode.</Copy>
      </View>
      <View style={s.stack}>
        <PrivacyDetail icon="mobile" title="On device first" caption="Device only keeps the submitted content on this phone." />
        <PrivacyDetail icon="cloud" title="Choose before cloud fallback" caption="Hybrid asks permission before it can send each request to Google Gemini." />
        <PrivacyDetail icon="check" title="You approve changes" caption="Suggestions stay in review until you approve." />
      </View>
      <View style={s.row}>
        <View style={[s.inset, s.flex, styles.legendCard]}><Chip label="On device" icon="mobile" tint={C.surface} style={styles.outlinedChip} /><Copy kind="caption">Processed on the phone</Copy></View>
        <View style={[s.inset, s.flex, styles.legendCard]}><Chip label="Cloud" icon="cloud" tint={C.violetTint} color={C.violet} /><Copy kind="caption">Handled in the cloud</Copy></View>
      </View>
      <View style={s.tight}>
        {(['hybrid', 'device'] as const).map((item) => (
          <Pressable key={item} accessibilityRole="button" accessibilityLabel={item === 'hybrid' ? 'Hybrid' : 'Device only'} accessibilityState={{ selected: choice === item }}
            onPress={() => setChoice(item)} style={[styles.option, choice === item && styles.optionActive]}>
            <View style={s.wrap}>
              <Copy kind="label">{item === 'hybrid' ? 'Hybrid' : 'Device only'}</Copy>
              {item === 'hybrid' && <Chip label="Recommended" tint={C.sun} color={C.ink} />}
            </View>
            <Copy kind="caption" color={choice === item ? C.violetInk : C.mutedInk}>
              {item === 'hybrid' ? 'On device first, cloud as a fallback.' : 'Keeps requests on the phone. Some requests may be unavailable.'}
            </Copy>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

function PrivacyDetail({ icon, title, caption }: { icon: 'mobile' | 'cloud' | 'check'; title: string; caption: string }) {
  const badge = icon === 'check'
    ? { tint: C.sunTint, color: C.sunInk }
    : icon === 'cloud'
      ? { tint: C.violetTint, color: C.violet }
      : { tint: C.mutedSurface, color: C.ink };
  return (
    <View style={s.row}>
      <View style={[styles.detailIcon, { backgroundColor: badge.tint }]}>
        <Icon name={icon} color={badge.color} size={20} />
      </View>
      <View style={s.flex}><Copy kind="label">{title}</Copy><Copy kind="caption" color={C.mutedInk}>{caption}</Copy></View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 20 },
  group: { backgroundColor: C.surface, borderRadius: 24, overflow: 'hidden' },
  line: { ...s.row, minHeight: 52, paddingHorizontal: 14, paddingVertical: 7, borderBottomColor: C.hairline, borderBottomWidth: StyleSheet.hairlineWidth },
  segment: { flexDirection: 'row', backgroundColor: C.mutedSurface, borderRadius: 999, padding: 3 },
  segmentBg: { position: 'absolute', top: 3, bottom: 3, left: 3, backgroundColor: C.ink, borderRadius: 999 },
  segmentPress: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  diagram: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center' },
  dashed: { width: 34, borderWidth: 1, borderColor: C.outline, borderStyle: 'dashed' },
  detailIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  legendCard: { backgroundColor: C.background },
  outlinedChip: { borderWidth: 1, borderColor: C.outline },
  option: { borderRadius: 24, padding: 14, gap: 4, backgroundColor: C.surface, borderWidth: 1, borderColor: C.hairline },
  optionActive: { borderWidth: 2, borderColor: C.violet, backgroundColor: C.violetTint },
});
