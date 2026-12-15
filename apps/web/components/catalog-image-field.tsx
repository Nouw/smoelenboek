'use client';

import { Button } from '@repo/ui/components/button';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';

type Kind = 'team' | 'committee';
const formats = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export function useCatalogImageSave(
  kind: Kind,
  options: {
    onSuccess: (item: { id: string }) => Promise<void>;
    onError: (error: Error) => void;
  },
) {
  const { locale } = useI18n();
  return useMutation({
    ...options,
    async mutationFn(data: FormData): Promise<{ id: string }> {
      data.set('kind', kind);
      data.delete('imageUrl');
      const base = (
        process.env.NEXT_PUBLIC_AUTH_URL ?? 'http://localhost:3002'
      ).replace(/\/+$/, '');
      const response = await fetch(base + '/media/catalog-image', {
        method: 'POST',
        credentials: 'include',
        body: data,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.id) {
        throw new Error(
          result?.message ||
            (locale === 'nl'
              ? 'Uploaden mislukt. Probeer het opnieuw.'
              : 'Upload failed. Please try again.'),
        );
      }
      return result;
    },
  });
}

export function CatalogImageField({
  kind,
  initialUrl,
}: {
  kind: Kind;
  initialUrl?: string | null;
}) {
  const { locale, t } = useI18n();
  const nl = locale === 'nl';
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState(false);
  const [url, setUrl] = useState(initialUrl ?? '');
  const hint = nl
    ? 'JPEG, PNG, WebP of GIF tot 5 MB'
    : 'JPEG, PNG, WebP or GIF up to 5 MB';
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  return (
    <div className="space-y-3">
      {(preview || (url && url === initialUrl)) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview || url}
          alt={nl ? 'Voorbeeld' : 'Preview'}
          className="h-28 w-full rounded-md bg-muted object-contain"
        />
      )}
      <div className="space-y-2">
        <Label htmlFor={kind + '-file'}>
          {nl ? 'Foto uploaden' : 'Upload photo'}
        </Label>
        <Input
          id={kind + '-file'}
          ref={input}
          name="file"
          type="file"
          accept={formats.join(',')}
          aria-describedby={kind + '-hint'}
          onChange={(event) => {
            const field = event.currentTarget;
            const file = field.files?.[0];
            const invalid =
              !!file &&
              (!formats.includes(file.type) ||
                !file.size ||
                file.size > 5 * 1024 * 1024);
            field.setCustomValidity(invalid ? hint : '');
            setError(invalid);
            setPreview(file && !invalid ? URL.createObjectURL(file) : '');
          }}
        />
        <p
          id={kind + '-hint'}
          className={
            error ? 'text-sm text-destructive' : 'text-xs text-muted-foreground'
          }
          role={error ? 'alert' : undefined}
        >
          {hint}
        </p>
        {(preview || error) && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (input.current) {
                input.current.value = '';
                input.current.setCustomValidity('');
              }
              setPreview('');
              setError(false);
            }}
          >
            {nl ? 'Selectie wissen' : 'Clear selection'}
          </Button>
        )}
      </div>
      {!preview && (
        <div className="space-y-2">
          <Label htmlFor={kind + '-image-url'}>
            {nl ? 'Of gebruik een URL' : 'Or use a URL'} (
            {t(
              kind === 'team'
                ? 'teams.admin.optional'
                : 'committees.admin.optional',
            )}
            )
          </Label>
          <Input
            id={kind + '-image-url'}
            name="imageUrl"
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
          {url && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setUrl('')}
            >
              {nl ? 'Foto verwijderen' : 'Remove photo'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
