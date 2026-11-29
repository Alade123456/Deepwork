import { Component, useEffect, type PropsWithChildren } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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
        <SafeAreaView style={[s.flex, { backgroundColor: C.surface, justifyContent: 'center', padding: 24 }]}>
          <View style={s.stack}>
            <Copy kind="title" header>Deep Work hit a problem</Copy>
            <Copy>{fatal ? 'Close and reopen the app to reload your workspace.' : 'Try reopening your workspace.'}</Copy>
            {!fatal && <Action label="Reopen workspace" onPress={() => this.setState({ failed: false })} />}
          </View>
        </SafeAreaView>
      ) : this.props.children}
    </>;
  }
}
