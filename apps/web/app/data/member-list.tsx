'use client';

import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { useI18n } from '@/lib/i18n';
import { localDate } from './dates';

export function useToday() {
  const [today, setToday] = useState(() => localDate(new Date()));
  useEffect(() => {
    const refresh = () => setToday(localDate(new Date()));
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return today;
}

export function MemberList<T extends { id: string; name: string }>({
  kind,
  query,
  members,
  render,
}: {
  kind: 'birthdays' | 'tenure';
  query: { isPending: boolean; isError: boolean; refetch: () => unknown };
  members: T[];
  render: (member: T, index: number) => ReactNode;
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const visible = members
    .map((member, index) => ({ member, index }))
    .filter(({ member }) => member.name.toLowerCase().includes(term));
  return (
    <section className="mx-auto w-full max-w-3xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">{t(`nav.${kind}`)}</h1>
        <p className="text-muted-foreground text-sm">
          {kind === 'tenure'
            ? t('memberData.source')
            : t('home.birthdaysDescription')}
        </p>
      </header>
      {query.isPending ? (
        <p role="status">{t('common.loading')}</p>
      ) : query.isError ? (
        <div role="alert" className="space-y-3">
          <p>{t('memberData.error')}</p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            {t('memberData.retry')}
          </Button>
        </div>
      ) : (
        <>
          <Input
            type="search"
            aria-label={t('common.search')}
            placeholder={t('common.search')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {visible.length ? (
            <ol className="divide-y overflow-hidden rounded-xl border bg-card">
              {visible.map(({ member, index }) => (
                <li key={member.id}>
                  <Link
                    href={`/profile/${member.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset"
                  >
                    {render(member, index)}
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p role="status">
              {kind === 'birthdays' && !term
                ? t('memberData.noBirthdays')
                : t('memberData.noMembers')}
            </p>
          )}
        </>
      )}
    </section>
  );
}
