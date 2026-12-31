import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../stores/theme';

export function ThemeToggle() {
  const { mode, toggle } = useTheme();
  const dark = mode === 'dark';
  return <button className="icon-button theme-toggle" type="button" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
    {dark ? <Sun size={18}/> : <Moon size={18}/>}
  </button>;
}
