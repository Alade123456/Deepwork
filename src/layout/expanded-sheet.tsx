import type { ReactElement } from 'react';

export type ExpandedSheetProps = { width: number; onClose: () => void; children: ReactElement };

export function ExpandedAndroidSheet({ children }: ExpandedSheetProps) {
  return <>{children}</>;
}

