export const themes = ['system', 'light', 'dark'] as const;
export type Theme = (typeof themes)[number];
export const themeKey = 'protos-theme';

let temporaryChoice: Theme | undefined;

export function readTheme(): Theme {
  if (temporaryChoice) return temporaryChoice;
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Browsers can disable storage.
  }
  return 'system';
}

export function applyTheme(theme: Theme) {
  const dark =
    theme === 'dark' ||
    (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
}

export function saveTheme(theme: Theme) {
  applyTheme(theme);
  try {
    localStorage.setItem(themeKey, theme);
    temporaryChoice = undefined;
  } catch {
    temporaryChoice = theme;
  }
}

// Run before the body is painted, including on pages without a theme menu.
export const themeScript = `(() => {
  let theme;
  try { theme = localStorage.getItem('${themeKey}'); } catch {}
  if (theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
})();`;

export function watchTheme(onChange: (choice: Theme) => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  function sync() {
    const choice = readTheme();
    applyTheme(choice);
    onChange(choice);
  }
  function onStorage(event: StorageEvent) {
    if (event.key === themeKey || event.key === null) sync();
  }
  sync();
  media.addEventListener('change', sync);
  window.addEventListener('storage', onStorage);
  return () => {
    media.removeEventListener('change', sync);
    window.removeEventListener('storage', onStorage);
  };
}
