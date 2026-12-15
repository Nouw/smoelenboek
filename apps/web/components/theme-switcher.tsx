'use client';

import { useContext } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@repo/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@repo/ui/components/dropdown-menu';
import { useI18n } from '@/lib/i18n';
import { ThemeContext } from '@/app/providers';
import { themes } from '@/lib/theme';

const icons = { light: Sun, dark: Moon, system: Monitor };

export function ThemeSwitcher() {
  const { t } = useI18n();
  const { theme, changeTheme } = useContext(ThemeContext);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="icon"
          variant="ghost"
          aria-label={t('theme.label')}
          title={t('theme.label')}
        >
          <Sun className="dark:hidden" />
          <Moon className="hidden dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => {
            const choice = themes.find((option) => option === value);
            if (choice) {
              changeTheme(choice);
            }
          }}
        >
          {themes.map((option) => {
            const Icon = icons[option];
            return (
              <DropdownMenuRadioItem key={option} value={option}>
                <Icon />
                {t(`theme.${option}`)}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
