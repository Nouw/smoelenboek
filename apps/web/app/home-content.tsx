'use client';

import { Volleyball } from 'lucide-react';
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

export function HomeContent() {
  const { t } = useI18n();

  return (
    <>
      <div className="club-banner rounded-xl p-5 sm:p-8 sm:pr-44">
        <Volleyball
          aria-hidden="true"
          strokeWidth={1.2}
          className="absolute -top-3 -right-3 -z-10 size-24 rotate-12 opacity-20 sm:top-1/2 sm:right-4 sm:size-40 sm:-translate-y-1/2 sm:opacity-90"
        />
        <p className="text-xs font-bold tracking-widest">USV PROTOS</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {t('home.title')}
        </h1>
        <p className="mt-2 text-sm sm:text-base">{t('home.description')}</p>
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
    <div className="grid gap-4 grid-cols-[repeat(auto-fit,minmax(min(100%,21rem),1fr))]">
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
