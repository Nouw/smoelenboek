'use client';

import { trpc } from '@/app/trpc';
import { useI18n } from '@/lib/i18n';
import { ranking } from '../dates';
import { MemberList, useToday } from '../member-list';

export default function TenurePage() {
  const query = trpc.data.joined.useQuery();
  const { locale, t } = useI18n();
  const today = useToday();
  const calendar = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const unit = (unit: string) =>
    new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' });
  const years = unit('year');
  const days = unit('day');
  return (
    <MemberList
      kind="tenure"
      query={query}
      members={ranking(query.data ?? [], today)}
      render={(member, index) => (
        <>
          <span className="min-w-8 text-muted-foreground tabular-nums">
            #{index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="break-words font-medium">{member.name}</div>
            <div className="text-sm text-muted-foreground">
              {t('memberData.since')}{' '}
              <time dateTime={member.date}>
                {calendar.format(new Date(member.date))}
              </time>
            </div>
          </div>
          <div className="text-right tabular-nums">
            {member.years > 0 && (
              <div className="font-medium">{years.format(member.years)}</div>
            )}
            <div className="text-sm text-muted-foreground">
              {days.format(member.days)}
            </div>
          </div>
        </>
      )}
    />
  );
}
