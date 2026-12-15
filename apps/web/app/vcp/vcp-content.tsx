'use client';

import { Button } from '@repo/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@repo/ui/components/dialog';
import { Input } from '@repo/ui/components/input';
import { Label } from '@repo/ui/components/label';
import {
  ImageIcon,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';

import { trpc } from '@/app/trpc';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useI18n } from '@/lib/i18n';

type Vcp = {
  id: string;
  name: string;
  phone: string;
  email: string;
  description: string | null;
  imageUrl: string | null;
};

export function VcpContent() {
  const { t } = useI18n();
  const { isAdmin } = useCurrentUser();
  const vcps = trpc.vcp.list.useQuery();
  const utils = trpc.useUtils();
  const [editor, setEditor] = useState<{ contact: Vcp | null } | null>(null);
  const [deleting, setDeleting] = useState<Vcp | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteVcp = trpc.vcp.delete.useMutation({
    async onSuccess() {
      setDeleting(null);
      await utils.vcp.list.invalidate();
    },
    onError(error) {
      setDeleteError(error.message);
    },
  });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t('vcp.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('vcp.description')}
          </p>
        </div>
        {isAdmin ? (
          <Button onClick={() => setEditor({ contact: null })}>
            <Plus />
            {t('vcp.add')}
          </Button>
        ) : null}
      </header>
      {vcps.isLoading ? (
        <p
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <Loader2 className="size-4 animate-spin" />
          {t('common.loading')}
        </p>
      ) : vcps.isError ? (
        <div className="space-y-3" role="alert">
          <p className="text-destructive">{vcps.error.message}</p>
          <Button variant="outline" onClick={() => void vcps.refetch()}>
            {t('vcp.retry')}
          </Button>
        </div>
      ) : vcps.data?.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          {t('vcp.empty')}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vcps.data?.map((vcp) => (
            <article
              key={vcp.id}
              className="overflow-hidden rounded-lg border bg-card text-card-foreground"
            >
              <div className="flex aspect-[4/3] items-center justify-center bg-muted text-muted-foreground">
                {vcp.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={vcp.imageUrl}
                    alt={vcp.name}
                    className="size-full object-cover"
                  />
                ) : (
                  <ImageIcon className="size-10" aria-hidden="true" />
                )}
              </div>
              <div className="space-y-3 p-4">
                <h2 className="text-lg font-semibold">{vcp.name}</h2>
                <a
                  className="flex items-center gap-2 break-all text-sm underline underline-offset-4"
                  href={`tel:${vcp.phone.replace(/[^+\d]/g, '')}`}
                >
                  <Phone className="size-4 shrink-0" aria-hidden="true" />
                  {vcp.phone}
                </a>
                <a
                  className="flex items-center gap-2 break-all text-sm underline underline-offset-4"
                  href={`mailto:${vcp.email}`}
                >
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  {vcp.email}
                </a>
                {vcp.description ? (
                  <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">
                    {vcp.description}
                  </p>
                ) : null}
                {isAdmin ? (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`${t('vcp.edit')} ${vcp.name}`}
                      onClick={() => setEditor({ contact: vcp })}
                    >
                      <Pencil />
                      {t('vcp.edit')}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      aria-label={`${t('vcp.delete')} ${vcp.name}`}
                      onClick={() => {
                        setDeleteError(null);
                        setDeleting(vcp);
                      }}
                    >
                      <Trash2 />
                      {t('vcp.delete')}
                    </Button>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
      {isAdmin && editor ? (
        <VcpEditor contact={editor.contact} onClose={() => setEditor(null)} />
      ) : null}
      <Dialog
        open={isAdmin && deleting !== null}
        onOpenChange={(open) => {
          if (!open && !deleteVcp.isPending) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('vcp.deleteTitle')}</DialogTitle>
            <DialogDescription>
              {t('vcp.deleteDescription')} {deleting?.name}
            </DialogDescription>
          </DialogHeader>
          {deleteError ? (
            <p role="alert" className="text-sm text-destructive">
              {deleteError}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={deleteVcp.isPending}
              onClick={() => setDeleting(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              disabled={deleteVcp.isPending}
              onClick={() => deleting && deleteVcp.mutate({ id: deleting.id })}
            >
              {deleteVcp.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Trash2 />
              )}
              {t('vcp.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function VcpEditor({
  contact,
  onClose,
}: {
  contact: Vcp | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const utils = trpc.useUtils();
  const create = trpc.vcp.create.useMutation();
  const update = trpc.vcp.update.useMutation();
  const [savedContact, setSavedContact] = useState(contact);
  const [image, setImage] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = {
      name: String(data.get('name') ?? '').trim(),
      phone: String(data.get('phone') ?? '').trim(),
      email: String(data.get('email') ?? '').trim(),
      description: String(data.get('description') ?? '').trim() || null,
    };
    setBusy(true);
    setError(null);
    let persisted = false;
    try {
      const saved = savedContact
        ? await update.mutateAsync({ id: savedContact.id, ...input })
        : await create.mutateAsync(input);
      setSavedContact(saved);
      persisted = true;
      if (image || removeImage) {
        const body = new FormData();
        if (image) body.append('file', image);
        const baseUrl = (
          process.env.NEXT_PUBLIC_AUTH_URL ?? 'http://localhost:3002'
        ).replace(/\/+$/, '');
        const response = await fetch(`${baseUrl}/media/vcp/${saved.id}/image`, {
          method: image ? 'POST' : 'DELETE',
          credentials: 'include',
          ...(image ? { body } : {}),
        });
        if (!response.ok) {
          const result = (await response.json().catch(() => null)) as {
            message?: string;
          } | null;
          throw new Error(result?.message ?? t('vcp.imageFailed'));
        }
      }
      onClose();
    } catch (failure) {
      setError(
        `${persisted ? `${t('vcp.contactSaved')} ` : ''}${failure instanceof Error ? failure.message : t('vcp.saveFailed')}`,
      );
    } finally {
      setBusy(false);
      await utils.vcp.list.invalidate();
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <form className="space-y-5" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>
              {savedContact ? t('vcp.edit') : t('vcp.add')}
            </DialogTitle>
            <DialogDescription>{t('vcp.formDescription')}</DialogDescription>
          </DialogHeader>
          <fieldset disabled={busy} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="vcp-name">{t('vcp.name')}</Label>
              <Input
                id="vcp-name"
                name="name"
                defaultValue={contact?.name}
                required
                maxLength={100}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vcp-phone">{t('vcp.phone')}</Label>
              <Input
                id="vcp-phone"
                name="phone"
                type="tel"
                defaultValue={contact?.phone}
                required
                maxLength={40}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vcp-email">{t('vcp.email')}</Label>
              <Input
                id="vcp-email"
                name="email"
                type="email"
                defaultValue={contact?.email}
                required
                maxLength={254}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vcp-description">
                {t('vcp.contactDescription')}
              </Label>
              <textarea
                id="vcp-description"
                name="description"
                defaultValue={contact?.description ?? ''}
                maxLength={2000}
                className="min-h-24 w-full resize-y rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vcp-image">{t('vcp.picture')}</Label>
              <Input
                id="vcp-image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                aria-describedby="vcp-image-help"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  if (file && file.size > 5 * 1024 * 1024) {
                    setError(t('vcp.imageTooLarge'));
                    event.target.value = '';
                    setImage(null);
                    return;
                  }
                  setImage(file);
                  setRemoveImage(false);
                  setError(null);
                }}
              />
              <p id="vcp-image-help" className="text-xs text-muted-foreground">
                {t('vcp.imageHelp')}
              </p>
            </div>
            {savedContact?.imageUrl && !removeImage && !image ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={savedContact.imageUrl}
                  alt={savedContact.name}
                  className="size-16 rounded object-cover"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setRemoveImage(true);
                    setImage(null);
                  }}
                >
                  {t('vcp.removePicture')}
                </Button>
              </div>
            ) : null}
            {removeImage ? (
              <p className="text-sm text-muted-foreground">
                {t('vcp.pictureWillRemove')}
              </p>
            ) : null}
          </fieldset>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : null}
              {t('vcp.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
