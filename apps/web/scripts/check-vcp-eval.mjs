import { readFile } from 'node:fs/promises';
import { evaluateVcpInteraction } from './vcp-interaction.mjs';

const root = new URL('../', import.meta.url);
const [content, translations, sidebar, home] = await Promise.all([
  readFile(new URL('app/vcp/vcp-content.tsx', root), 'utf8'),
  readFile(new URL('lib/i18n.tsx', root), 'utf8'),
  readFile(new URL('components/app-sidebar.tsx', root), 'utf8'),
  readFile(new URL('app/home-navigation.ts', root), 'utf8'),
]);

// Repository-style source checks complement the executable server permission tests.
// They do not claim to replace browser interaction testing.
const criteria = [
  ...(await evaluateVcpInteraction()),
  [
    'Members can discover the directory',
    /url: '\/vcp'/.test(sidebar) && /url: '\/vcp'/.test(home),
  ],
  [
    'Directory handles loading and request errors',
    /isLoading/.test(content) &&
      /isError/.test(content) &&
      /refetch/.test(content),
  ],
  ['Empty directory has an explicit state', /length === 0/.test(content)],
  [
    'Contact details support calling and email',
    /mailto:/.test(content) && /tel:/.test(content),
  ],
  [
    'Admin controls use the current user role',
    /useCurrentUser/.test(content) && /isAdmin/.test(content),
  ],
  [
    'Contact form validates email and phone',
    /type="email"/.test(content) &&
      /type="tel"/.test(content) &&
      /required/.test(content),
  ],
  [
    'Contact picture can be uploaded and removed',
    /type="file"/.test(content) &&
      /method: image \? 'POST' : 'DELETE'/.test(content),
  ],
  ['Changes refresh the member directory', /list\.invalidate/.test(content)],
  [
    'Forms and errors are accessible',
    /<Label/.test(content) &&
      /role="alert"/.test(content) &&
      /DialogTitle/.test(content),
  ],
  [
    'Directory supports Dutch and English',
    (translations.match(/^ {4}vcp: \{/gm) ?? []).length === 2 &&
      translations.includes("contactDescription: 'Beschrijving (optioneel)'") &&
      translations.includes("contactDescription: 'Description (optional)'"),
  ],
];

for (const [criterion, passed] of criteria) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${criterion}`);
}
const score = Math.round(
  (100 * criteria.filter(([, passed]) => passed).length) / criteria.length,
);
if (score !== 100)
  throw new Error(`VCP page eval scored ${score}/100; required 100.`);
console.log(`VCP page eval passed with ${score}/100.`);
