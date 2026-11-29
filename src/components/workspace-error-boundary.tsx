import { Component, useEffect, type PropsWithChildren } from 'react';
import { View } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import { usePathname } from 'expo-router';
import { Screen } from '@/layout/screen';

import { Action, C, Copy, s } from './preview-ui';

type GlobalErrorHandler = (error: unknown, fatal?: boolean) => void;
type ErrorUtils = {
  getGlobalHandler: () => GlobalErrorHandler;
  setGlobalHandler: (handler: GlobalErrorHandler) => void;
};

function GlobalErrors({ onFatal }: { onFatal: () => void }) {
  useEffect(() => {
    if (__DEV__) return;
    const errors = (globalThis as typeof globalThis & { ErrorUtils?: ErrorUtils }).ErrorUtils;
    if (!errors) return;
    const previous = errors.getGlobalHandler();
    errors.setGlobalHandler((_, fatal) => { if (fatal) onFatal(); });
    return () => errors.setGlobalHandler(previous);
  }, [onFatal]);
  return null;
}

export class WorkspaceErrorBoundary extends Component<PropsWithChildren, { failed: boolean; fatal: boolean }> {
  state = { failed: false, fatal: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  private handleFatal = () => { this.setState({ fatal: true }); };

  render() {
    const { failed, fatal } = this.state;
    return <>
      <GlobalErrors onFatal={this.handleFatal} />
      {failed || fatal ? (
        <Screen style={{ backgroundColor: C.surface }} contentStyle={{ justifyContent: 'center' }}>
          <View style={s.stack}>
            <Copy kind="title" header>Deep Work hit a problem</Copy>
            <Copy>{fatal ? 'Close and reopen the app to reload your workspace.' : 'Try reopening your workspace.'}</Copy>
            {!fatal && <Action label="Reopen workspace" onPress={() => this.setState({ failed: false })} />}
          </View>
        </Screen>
      ) : this.props.children}
    </>;
  }
}

export function ScreenErrorBoundary({ retry }: ErrorBoundaryProps) {
  const pathname = usePathname();
  const tab = pathname === '/today' || pathname === '/goals' || pathname === '/habits';
  return (
    <Screen tab={tab} style={{ backgroundColor: C.surface }} contentStyle={{ justifyContent: 'center' }}>
      <Copy kind="title" header>Deep Work hit a problem</Copy>
      <Copy>Try reopening your workspace.</Copy>
      <Action label="Reopen workspace" onPress={retry} />
    </Screen>
  );
}
