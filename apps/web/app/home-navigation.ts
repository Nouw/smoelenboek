import { Cake, CalendarRange, FileText, HeartHandshake, Handshake, ShieldCheck, Trophy, UsersRound, Vote } from 'lucide-react';

export const homeNavigationItems = [
  { key: 'vcp', icon: HeartHandshake, url: '/vcp' },
  {
    key: 'teams',
    icon: UsersRound,
    url: '/teams/men',
  },
  {
    key: 'committees',
    icon: ShieldCheck,
    url: '/committees',
  },
  {
    key: 'documents',
    icon: FileText,
    url: '/documents',
  },
  {
    key: 'protototo',
    icon: Trophy,
    url: '/protototo',
  },
  {
    key: 'polls',
    icon: Vote,
    url: '/polls',
  },
  {
    key: 'sponsorhengel',
    icon: Handshake,
    url: '/sponsorhengel',
  },
] as const;

export const dataNavigationItems = [
  { key: 'birthdays', icon: Cake, url: '/data/birthdays' },
  { key: 'tenure', icon: CalendarRange, url: '/data/tenure' },
] as const;

export type HomeNavigationItem =
  | (typeof homeNavigationItems)[number]
  | (typeof dataNavigationItems)[number];
