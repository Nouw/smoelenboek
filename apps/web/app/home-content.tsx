'use client';

import { Card } from '@repo/ui/components/card';
import { useI18n, type TranslationKey } from '@/lib/i18n';
import {
  dataNavigationItems,
  homeNavigationItems,
  type HomeNavigationItem,
} from './home-navigation';
import { SectionPlaceholder } from './home-section-placeholder';

const homeCopy = {
  vcp: { label: 'nav.vcp', description: 'home.vcpDescription' },
  teams: {
    label: 'nav.teams',
    description: 'home.teamsDescription',
  },
  committees: {
    label: 'nav.committees',
    description: 'home.committeesDescription',
  },
  birthdays: {
    label: 'nav.birthdays',
    description: 'home.birthdaysDescription',
  },
  tenure: { label: 'nav.tenure', description: 'home.tenureDescription' },
  documents: {
    label: 'nav.documents',
    description: 'home.documentsDescription',
  },
  protototo: {
    label: 'nav.protototo',
    description: 'home.protototoDescription',
  },
  polls: {
    label: 'nav.polls',
    description: 'home.pollsDescription',
  },
  sponsorhengel: {
    label: 'nav.sponsorhengel',
    description: 'home.sponsorhengelDescription',
  },
} satisfies Record<
  HomeNavigationItem['key'],
  { label: TranslationKey; description: TranslationKey }
>;

const featured = homeNavigationItems.filter(
  ({ key }) => key === 'teams' || key === 'committees',
);
const contact = homeNavigationItems.filter(({ key }) => key === 'vcp');
const club = homeNavigationItems.filter(
  ({ key }) => key !== 'teams' && key !== 'committees' && key !== 'vcp',
);

export function HomeContent() {
  const { t } = useI18n();

  function links(items: readonly HomeNavigationItem[]) {
    return items.map((item) => {
      const copy = homeCopy[item.key];
      return (
        <SectionPlaceholder
          key={item.key}
          item={item}
          label={t(copy.label)}
          description={t(copy.description)}
        />
      );
    });
  }

  function group(title: TranslationKey, items: readonly HomeNavigationItem[]) {
    return (
      <section className="min-w-0 space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">{t(title)}</h2>
        <Card className="gap-0 divide-y rounded-2xl py-0 shadow-xs">
          {links(items)}
        </Card>
      </section>
    );
  }

  return (
    <div className="@container mx-auto w-full max-w-6xl space-y-7">
      <header className="space-y-2">
        <p className="text-primary text-xs font-bold tracking-[0.16em]">
          USV PROTOS
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {t('home.title')}
        </h1>
        <p className="text-muted-foreground text-sm">{t('home.description')}</p>
      </header>
      <div className="grid gap-4 @2xl:grid-cols-2">{links(featured)}</div>
      <div className="grid gap-6 @2xl:grid-cols-2">
        {group('home.club', club)}
        <div className="min-w-0 space-y-6">
          {group('nav.data', dataNavigationItems)}
          {group('home.contact', contact)}
        </div>
      </div>
    </div>
  );
}
