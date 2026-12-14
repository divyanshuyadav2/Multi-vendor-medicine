'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogShell } from '@/components/ui/dialog-shell';
import { CloseButton } from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { useT } from '@/i18n/i18n-provider';
import { useCreateShoppingList, useUpdateShoppingList } from '../hooks';

/** `list` given = rename (Angular: CreateShoppingListComponent type "update"); otherwise create. */
export interface ListFormTarget {
  id: number;
  name: string;
  isPrimary: boolean;
}

interface ListFormDialogProps {
  open: boolean;
  onClose: () => void;
  list?: ListFormTarget | null;
  onSaved?: () => void;
}

export function ListFormDialog({ open, onClose, list, onSaved }: ListFormDialogProps) {
  const t = useT();
  const title = list ? t('Update list') : t('Create a new list');
  return (
    <DialogShell open={open} onClose={onClose} label={title} className="inset-0 m-auto h-fit w-[500px] max-w-[calc(100vw-32px)] rounded-lg shadow-2xl">
      <div className="relative border-b border-[#d5d9d9] bg-[#f0f2f2] px-12 pt-3 pb-2 text-center">
        <h2 className="text-2xl font-medium text-ink">{title}</h2>
        <CloseButton onClick={onClose} className="absolute top-2 right-2 size-9 [&_svg]:size-4" />
      </div>
      {/* Remounted on every open so the fields start from the list. */}
      {open && <ListForm key={list?.id ?? 'new'} list={list ?? null} onDone={onClose} onSaved={onSaved} />}
    </DialogShell>
  );
}

function ListForm({ list, onDone, onSaved }: { list: ListFormTarget | null; onDone: () => void; onSaved?: () => void }) {
  const t = useT();
  const create = useCreateShoppingList();
  const update = useUpdateShoppingList();
  const [name, setName] = useState(list?.name ?? '');
  const [primary, setPrimary] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = create.isPending || update.isPending;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('Please enter a list name'));
      return;
    }
    const body = { name: trimmed, is_primary: (primary || list?.isPrimary ? 1 : 0) as 0 | 1 };
    const options = {
      onSuccess: () => {
        onSaved?.();
        onDone();
      },
      // Angular closed the dialog without a message when saving failed.
      onError: onDone,
    };
    if (list) update.mutate({ listId: list.id, ...body }, options);
    else create.mutate(body, options);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="p-6">
      <label htmlFor="list-name" className="mb-1.5 block text-lg font-medium text-ink">
        {t('Enter List Name')}
      </label>
      <Input
        id="list-name"
        autoFocus
        placeholder={t('Enter Name')}
        value={name}
        maxLength={60}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'list-name-error' : undefined}
        onChange={(event) => {
          setName(event.target.value);
          setError(null);
        }}
        className="h-auto p-3 text-base"
      />
      {error && (
        <p id="list-name-error" role="alert" className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
      {/* The primary list can't be "un-primaried" here, as in Angular. */}
      {!list?.isPrimary && (
        <Checkbox label={t('Set as Primary list')} checked={primary} onChange={(event) => setPrimary(event.target.checked)} className="my-5" />
      )}
      <Button type="submit" fullWidth loading={pending} className="mt-3 rounded-lg">
        {list ? t('Update') : t('Save')}
      </Button>
    </form>
  );
}
