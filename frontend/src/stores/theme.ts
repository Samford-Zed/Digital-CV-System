import { create } from 'zustand';

type ThemeMode = 'light' | 'dark';
interface ThemeState { mode: ThemeMode; toggle: () => void }

function initialMode(): ThemeMode {
  try {
    return localStorage.getItem('credicv-theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function applyMode(mode: ThemeMode) {
  document.documentElement.dataset.theme = mode;
  try {
    localStorage.setItem('credicv-theme', mode);
  } catch {
    // Theme stays active for this page session when storage is unavailable.
  }
}

export const useTheme = create<ThemeState>((set, get) => {
  const mode = initialMode();
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = mode;
  return {
    mode,
    toggle: () => {
      const next = get().mode === 'dark' ? 'light' : 'dark';
      applyMode(next);
      set({ mode: next });
    },
  };
});
