import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { HomeNavigationItem } from './home-navigation';

const iconStyles = {
  vcp: 'bg-rose-100 text-rose-800',
  teams: 'bg-sky-100 text-sky-800',
  committees: 'bg-violet-100 text-violet-800',
  documents: 'bg-indigo-100 text-indigo-800',
  protototo: 'bg-amber-100 text-amber-800',
  polls: 'bg-teal-100 text-teal-800',
  sponsorhengel: 'bg-orange-100 text-orange-800',
  birthdays: 'bg-pink-100 text-pink-800',
  tenure: 'bg-cyan-100 text-cyan-800',
} satisfies Record<HomeNavigationItem['key'], string>;

export function SectionPlaceholder({
  label,
  description,
  item,
}: {
  label: string;
  description: string;
  item: HomeNavigationItem;
}) {
  return (
    <Link
      href={item.url}
      className="group min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="h-full justify-center py-5 transition-shadow hover:border-primary/40 hover:shadow-md">
        <CardHeader className="px-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${iconStyles[item.key]}`}
            >
              <item.icon className="size-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1 [overflow-wrap:anywhere]">
              <CardTitle className="leading-snug">{label}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
            <ChevronRight
              aria-hidden="true"
              className="text-muted-foreground group-hover:text-primary size-4 shrink-0"
            />
          </div>
        </CardHeader>
      </Card>
    </Link>
  );
}
