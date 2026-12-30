import { Moon, Sun } from 'lucide-react';

import { IconButton } from '@/shared/ui/Button/IconButton';

import { useTheme } from '../theme';

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <IconButton
      label={dark ? 'Przełącz na jasny motyw' : 'Przełącz na ciemny motyw'}
      icon={dark ? <Sun /> : <Moon />}
      onClick={toggle}
    />
  );
}
