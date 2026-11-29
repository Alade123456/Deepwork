import { router } from 'expo-router';
import { useState } from 'react';

import { PreviewGoogleButton } from '@/components/preview-google-button';
import { Action, Copy, Header, Notice, Page, Tile } from '@/components/preview-ui';
import { usePreview } from '@/data/preview-state';
import { getErrorCode } from '@/lib/ai-service';

export default function SignUpScreen() {
  const { ready, signIn } = usePreview();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function createAccount() {
    if (pending || !ready) return;
    setPending(true);
    setError(false);
    try {
      await signIn();
      router.dismissTo('/today');
    } catch (failure) {
      setError(getErrorCode(failure) !== 'AUTH_CANCELLED');
    } finally {
      setPending(false);
    }
  }

  return <Page>
    <Header title="Create an account" back={() => router.dismissTo('/entry')} />
    <Tile icon="person" size={56} />
    <Copy>Use Google to create a Deep Work account. Your guest workspace stays separate on this phone.</Copy>
    <PreviewGoogleButton onPress={pending || !ready ? undefined : () => { void createAccount(); }} />
    {error && <Notice title="Google sign-in is unavailable" danger />}
    <Action label="Back to sign-in" mode="text" onPress={() => router.dismissTo('/entry')} />
  </Page>;
}
