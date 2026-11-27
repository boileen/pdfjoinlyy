import type { SplitMode } from '@/app/store';
import { Tabs } from '@/features/ui/Tabs';

const MODES: Array<{ id: SplitMode; label: string }> = [
  { id: 'extract', label: 'Extract Pages' },
  { id: 'range', label: 'By Range' },
  { id: 'interval', label: 'By Interval' },
  { id: 'burst', label: 'Burst All Pages' },
];

interface SplitModePickerProps {
  mode: SplitMode;
  onChange: (mode: SplitMode) => void;
}

export function SplitModePicker({ mode, onChange }: SplitModePickerProps) {
  return (
    <Tabs
      active={mode}
      items={MODES}
      onChange={(id) => onChange(id as SplitMode)}
    />
  );
}
