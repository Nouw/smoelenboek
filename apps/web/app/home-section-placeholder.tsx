import { CardDescription, CardTitle } from '@repo/ui/components/card';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { HomeNavigationItem } from './home-navigation';

export function SectionPlaceholder({
  label,
  description,
  item,
}: {
  label: string;
  description: string;
  item: HomeNavigationItem;
}) {
  const featured = item.key === 'teams' || item.key === 'committees';
  const Arrow = featured ? ArrowUpRight : ChevronRight;

  return (
    <Link
      href={item.url}
      className={`group relative flex min-w-0 gap-4 transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        featured
          ? 'directory-feature isolate flex-col items-start overflow-hidden rounded-2xl p-6 text-white'
          : 'items-center px-5 py-4 first:rounded-t-2xl last:rounded-b-2xl hover:bg-accent/50'
      }`}
      data-destination={item.key}
    >
      <item.icon
        aria-hidden="true"
        className={featured ? 'mb-2 size-7' : 'text-primary size-5 shrink-0'}
      />
      <div className="min-w-0 flex-1 space-y-1 [overflow-wrap:anywhere]">
        <CardTitle
          className={
            featured ? 'text-2xl tracking-tight' : 'text-sm leading-snug'
          }
        >
          {label}
        </CardTitle>
        <CardDescription className={featured ? 'text-white/90' : ''}>
          {description}
        </CardDescription>
      </div>
      <Arrow
        aria-hidden="true"
        className={
          featured
            ? 'absolute top-5 right-5 size-6 motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5'
            : 'text-muted-foreground group-hover:text-primary size-4 shrink-0'
        }
      />
    </Link>
  );
}
