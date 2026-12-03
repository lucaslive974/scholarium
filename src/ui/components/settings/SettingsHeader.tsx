import { ArrowLeftIcon, Button } from '@ui';
import { memo } from 'react';

export interface SettingsHeaderProps {
  readonly onBack: () => void;
  readonly backLabel?: string;
}

export const SettingsHeader = memo(function SettingsHeader({
  onBack,
  backLabel = 'Library',
}: SettingsHeaderProps) {
  return (
    <header className="sticky top-safe z-20 app-header-bar">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          iconLeft={<ArrowLeftIcon className="h-3.5 w-3.5" />}
          onClick={onBack}
        >
          {backLabel}
        </Button>
        <h1 className="text-sm font-semibold text-tx-main tracking-tight">Preferences</h1>
      </div>
    </header>
  );
});
