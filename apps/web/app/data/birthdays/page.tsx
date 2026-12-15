'use client';

import { trpc } from '@/app/trpc';
import { useI18n } from '@/lib/i18n';
import { upcoming } from '../dates';
import { MemberList, useToday } from '../member-list';

export default function BirthdaysPage() {
  const query = trpc.data.birthdays.useQuery();
  const { locale, t } = useI18n();
  const today = useToday();
  const calendar = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const relative = new Intl.RelativeTimeFormat(locale);
  return (
    <MemberList
      kind="birthdays"
      query={query}
      members={upcoming(query.data ?? [], today)}
      render={(member) => (
        <>
          <div className="min-w-0 flex-1">
            <div className="break-words font-medium">{member.name}</div>
            <time
              className="text-sm text-muted-foreground"
              dateTime={member.date}
            >
              {calendar.format(new Date(member.date))}
            </time>
          </div>
          <span
            className={
              member.days === 0
                ? 'rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground'
                : 'text-sm text-muted-foreground'
            }
          >
            {member.days === 0
              ? t('memberData.today')
              : member.days === 1
                ? t('memberData.tomorrow')
                : relative.format(member.days, 'day')}
          </span>
        </>
      )}
    />
  );
}
