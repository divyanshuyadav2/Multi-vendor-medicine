'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DialogShell } from '@/components/ui/dialog-shell';
import { CloseButton } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { notify } from '@/lib/notify';
import { sortLists } from '../api';
import { useShoppingLists, useToggleListItem } from '../hooks';
import { DeleteListDialog } from './delete-list-dialog';
import { ListFormDialog } from './list-form-dialog';

interface SaveToListDialogProps {
  open: boolean;
  onClose: () => void;
  productId: number;
  /** Lists that already contain the product. */
  listIds: number[];
  onListIdsChange: (ids: number[]) => void;
}

/**
 * "Choose Your List" dialog behind the heart on product cards (Angular:
 * ShoppingListPopUpComponent). Ticking a list saves the product to it, unticking
 * removes it; both close the dialog, as in Angular.
 */
export function SaveToListDialog({ open, onClose, productId, listIds, onListIdsChange }: SaveToListDialogProps) {
  const t = useT();
  const { data: lists, isPending } = useShoppingLists({ enabled: open });
  const toggle = useToggleListItem();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<{ id: number; name: string } | null>(null);

  const onToggle = (listId: number) => {
    const inList = listIds.includes(listId);
    toggle.mutate(
      { productId, listId, inList },
      {
        onSuccess: (response) => {
          onListIdsChange(inList ? listIds.filter((id) => id !== listId) : [...listIds, listId]);
          void notify.toast(inList ? t('Item removed from shopping list successfully') : `${t('Saved to')} ${response.shopping_list_name ?? ''}`.trim());
          onClose();
        },
        onError: (error) => void notify.toast(errorMessage(error), 'error'),
      },
    );
  };

  return (
    <>
      <DialogShell
        open={open}
        onClose={onClose}
        label={t('Choose Your List')}
        className="inset-0 m-auto h-fit max-h-[85dvh] w-[400px] max-w-[calc(100vw-32px)] rounded shadow-2xl"
      >
        <div className="relative px-6 pt-6 pb-5">
          <CloseButton onClick={onClose} className="absolute top-1.5 right-1.5 size-8 [&_svg]:size-[18px]" />
          <h2 className="mb-3 text-[22px] font-bold text-ink">{t('Choose Your List')}</h2>
          <ul className="max-h-[50dvh] overflow-y-auto" aria-busy={toggle.isPending}>
            {sortLists(lists ?? []).map((list) => (
              <li key={list.id} className="flex items-center justify-between gap-3 py-1.5">
                <label className="flex min-w-0 cursor-pointer items-center gap-2.5 text-[15px] text-ink">
                  <input
                    type="checkbox"
                    checked={listIds.includes(list.id)}
                    disabled={toggle.isPending}
                    onChange={() => onToggle(list.id)}
                    className="size-4 shrink-0 cursor-pointer accent-brand-orange"
                  />
                  <span className="truncate">{list.name}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setDeleting({ id: list.id, name: list.name })}
                  aria-label={`${t('Delete')} ${list.name}`}
                  className="grid size-7 shrink-0 cursor-pointer place-items-center text-ink hover:text-danger"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
            {(isPending || toggle.isPending) && (
              <li className="flex justify-center py-2">
                <Spinner className="size-5 text-ink" />
              </li>
            )}
          </ul>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="mt-2 flex w-full cursor-pointer items-center justify-center border border-[#356186] bg-[#356186] px-[15px] py-2.5 text-white transition-colors hover:border-[#f58314] hover:bg-[#f58314]"
          >
            <span className="mr-2.5">+</span>
            {t('Create a new Shopping List')}
          </button>
        </div>
      </DialogShell>
      <ListFormDialog open={creating} onClose={() => setCreating(false)} />
      <DeleteListDialog list={deleting} onClose={() => setDeleting(null)} onDeleted={(id) => onListIdsChange(listIds.filter((listId) => listId !== id))} />
    </>
  );
}
