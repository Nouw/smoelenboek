'use client';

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
  birthdays: { label: 'nav.birthdays', description: 'home.birthdaysDescription' },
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

export function HomeContent() {
  const { t } = useI18n();

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-normal">
          {t('home.title')}
        </h1>
        <p className="text-muted-foreground text-sm">{t('home.description')}</p>
      </div>
      <HomeGrid items={homeNavigationItems} />
      <section aria-labelledby="data-heading" className="space-y-4">
        <h2 id="data-heading" className="text-xl font-semibold">
          {t('nav.data')}
        </h2>
        <HomeGrid items={dataNavigationItems} />
      </section>
    </>
  );
}

function HomeGrid({ items }: { items: readonly HomeNavigationItem[] }) {
  const { t } = useI18n();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((item) => {
        const copy = homeCopy[item.key];
        return (
          <SectionPlaceholder
            key={item.key}
            item={item}
            label={t(copy.label)}
            description={t(copy.description)}
          />
        );
      })}
    </div>
  );
}
