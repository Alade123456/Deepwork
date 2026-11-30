import { Pressable, View } from 'react-native';

import type { InferenceDecision } from '@/lib/ai-service';
import { C, Copy, Sheet, Tile } from './preview-ui';

const options = [
  { value: 'device', icon: 'mobile', label: 'On device', detail: 'Keeps this request on your phone.' },
  { value: 'cloud', icon: 'cloud', label: 'Cloud fallback', detail: 'Sends this request to Google Gemini if needed.' },
] as const;

export function InferenceChooser({ open, onDecide }: {
  open: boolean;
  onDecide: (decision: InferenceDecision) => void;
}) {
  if (!open) return null;

  return (
    <Sheet onClose={() => onDecide('cancel')}>
      <Copy kind="heading" header>Choose AI processing</Copy>
      <View className="gap-2">
        {options.map(({ value, icon, label, detail }) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={detail}
            onPress={() => onDecide(value)}
            className="min-h-12 flex-row items-center gap-3 rounded-2xl border p-3 active:opacity-70"
            style={{ backgroundColor: C.background, borderColor: C.hairline }}>
            <Tile icon={icon} size={40} />
            <View className="min-w-0 flex-1 gap-0.5">
              <Copy kind="label">{label}</Copy>
              <Copy kind="caption" color={C.mutedInk}>{detail}</Copy>
            </View>
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="button" onPress={() => onDecide('cancel')} className="min-h-12 items-center justify-center px-3 active:opacity-70">
        <Copy kind="label" color={C.violet}>Cancel</Copy>
      </Pressable>
    </Sheet>
  );
}
