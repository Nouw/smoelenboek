const amsterdam = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Amsterdam',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function localDate(instant: Date) {
  return amsterdam.format(instant);
}

// Use UTC midnight as a calendar-day index so DST never changes the day count.
function daysBetween(start: string, end: string) {
  return (Date.parse(end) - Date.parse(start)) / 86_400_000;
}

function anniversary(year: number, monthDay: string) {
  const date = `${year}-${monthDay}`;
  if (monthDay === '02-29' && new Date(date).getUTCMonth() !== 1) {
    return `${year}-02-28`;
  }
  return date;
}

type Member = { id: string; name: string };

export function upcoming(
  members: (Member & { monthDay: string })[],
  today: string,
) {
  const year = Number(today.slice(0, 4));
  return members
    .map((member) => {
      let date = anniversary(year, member.monthDay);
      if (date < today) date = anniversary(year + 1, member.monthDay);
      return { ...member, date, days: daysBetween(today, date) };
    })
    .sort((a, b) => a.days - b.days || a.name.localeCompare(b.name, 'nl'));
}

export function ranking(
  members: (Member & { joined: string })[],
  today: string,
) {
  const year = Number(today.slice(0, 4));
  return members
    .map((member) => {
      const date = localDate(new Date(member.joined));
      const years =
        year -
        Number(date.slice(0, 4)) -
        Number(anniversary(year, date.slice(5)) > today);
      return { ...member, date, years, days: daysBetween(date, today) };
    })
    .filter((member) => member.days >= 0)
    .sort((a, b) => b.days - a.days || a.name.localeCompare(b.name, 'nl'));
}
