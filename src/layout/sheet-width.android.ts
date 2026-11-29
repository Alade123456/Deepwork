import { width } from '@expo/ui/jetpack-compose/modifiers';

export function sheetWidthModifiers(availableWidth: number) {
  return availableWidth > 0 ? [width(availableWidth)] : undefined;
}
