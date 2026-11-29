import { View } from 'react-native';

import type { CloudReviewDecision } from '@/lib/ai-service';
import { Action, Copy, Sheet, s } from './preview-ui';

export function CloudInputReview({ input, onDecide }: {
  input: string | null;
  onDecide: (decision: CloudReviewDecision) => void;
}) {
  if (input === null) return null;

  return (
    <Sheet onClose={() => onDecide('cancel')} footer={<View style={s.tight}>
        <Action label="Allow cloud fallback" onPress={() => onDecide('cloud')} />
      <Action label="Use device only" mode="secondary" onPress={() => onDecide('device')} />
      <Action label="Cancel" mode="text" onPress={() => onDecide('cancel')} />
      </View>}>
      <Copy kind="title" header>Review cloud input</Copy>
      <Copy>If your phone can’t finish this request, Gemini may receive the data below. Google can use free-tier requests and responses to improve its services.</Copy>
      <View style={s.inset}>
        <Copy kind="label">Data Gemini may receive</Copy>
        <Copy kind="mono">{JSON.stringify(JSON.parse(input), null, 2)}</Copy>
      </View>
      <Copy kind="caption">Allow fallback only if this data contains no personal, confidential, or sensitive information.</Copy>
    </Sheet>
  );
}
