'use client';

import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { DialogShell } from '@/components/ui/dialog-shell';
import { storageImageUrl } from '@/features/products/utils';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { notify } from '@/lib/notify';
import { useSetItemNotes } from '../hooks';
import type { ItemNotes, ListItem } from '../types';
import { itemPrice, money, titleCase } from '../utils';
import { ItemImage } from './item-image';

const COMMENT_MAX = 250;
const field =
  'h-[38px] w-full rounded-[2.5px] border border-[#ced4da] bg-white px-2 py-1.5 text-[13px] text-[#495057] focus:border-brand-focus focus:outline-none';
const label = 'text-[13px] font-semibold text-[#333]';

interface ItemNotesDialogProps {
  listId: number;
  item: ListItem | null;
  onClose: () => void;
}

/** "Add Comment, Quantity & Priority" (Angular: AddCommentComponent). */
export function ItemNotesDialog({ listId, item, onClose }: ItemNotesDialogProps) {
  const t = useT();
  return (
    <DialogShell
      open={item !== null}
      onClose={onClose}
      label={t('Add Comment, Quantity & Priority')}
      className="inset-0 m-auto h-fit max-h-[95dvh] w-[550px] max-w-[calc(100vw-32px)] flex-col rounded-md shadow-2xl open:flex"
    >
      {item && <NotesForm key={item.product_id} listId={listId} item={item} onDone={onClose} />}
    </DialogShell>
  );
}

function NotesForm({ listId, item, onDone }: { listId: number; item: ListItem; onDone: () => void }) {
  const t = useT();
  const save = useSetItemNotes(listId);
  // Angular filled the form from the shopping_list_* fields only.
  const [notes, setNotes] = useState<ItemNotes>({
    comment: item.shopping_list_comment ?? '',
    priority: (item.shopping_list_priority ?? '') as ItemNotes['priority'],
    needs: item.shopping_list_needs === null || item.shopping_list_needs === undefined ? '' : String(item.shopping_list_needs),
    has: item.shopping_list_has === null || item.shopping_list_has === undefined ? '' : String(item.shopping_list_has),
  });
  const set = <K extends keyof ItemNotes>(key: K, value: ItemNotes[K]) => setNotes((prev) => ({ ...prev, [key]: value }));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(
      { productId: item.product_id, notes },
      {
        onSuccess: (response) => {
          onDone();
          void notify.toast(response.message || t('Saved'));
        },
        onError: (error) => void notify.toast(errorMessage(error), 'error'),
      },
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-between rounded-t-md border-b border-[#d5d9d9] bg-[#f0f2f2] px-5 py-3.5">
        <h2 className="text-[15px] font-semibold text-header">{t('Add Comment, Quantity & Priority')}</h2>
        <button type="button" onClick={onDone} aria-label={t('Close')} className="cursor-pointer text-[#555] hover:text-[#be0000]">
          <X className="size-6" aria-hidden />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <div className="mb-4 flex items-center gap-3.5 rounded-md border border-[#e8e8e8] bg-[#fafafa] px-3 py-2.5">
          <ItemImage src={storageImageUrl(item.featured_image_name, item.featured_dir_name)} alt={item.product_name} className="size-[70px] p-0" />
          <div className="min-w-0">
            <p className="mb-1 text-sm font-semibold wrap-anywhere text-header">{item.product_name}</p>
            <p className="mb-[3px]">
              <span className="mr-1.5 text-sm font-bold text-[#b12704]">{money(itemPrice(item).final)}</span>
              {itemPrice(item).hasDiscount && <span className="text-xs text-[#999] line-through">{money(itemPrice(item).original)}</span>}
            </p>
            <p className="text-xs text-[#666]">
              {t('Sold by')}: {titleCase(item.store_name)}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="notes-comment" className={label}>
              {t('Comment')}
            </label>
            <textarea
              id="notes-comment"
              value={notes.comment}
              maxLength={COMMENT_MAX}
              onChange={(event) => set('comment', event.target.value)}
              placeholder={t('Add a note for this item...')}
              className="h-20 w-full resize-none rounded-[2.5px] border border-[#ced4da] p-2 text-[13px] focus:border-[#007185] focus:shadow-[0_0_0_3px_#c8f3fa] focus:outline-none"
            />
            <span className="text-right text-[11px] text-[#888]">
              {COMMENT_MAX - notes.comment.length} {t('characters remaining')}
            </span>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="flex min-w-[100px] flex-[1_1_120px] flex-col gap-1">
              <label htmlFor="notes-priority" className={label}>
                {t('Priority')}
              </label>
              <select
                id="notes-priority"
                value={notes.priority}
                onChange={(event) => set('priority', event.target.value as ItemNotes['priority'])}
                className={field}
              >
                <option value="">-- Select --</option>
                <option value="Low">{t('Low')}</option>
                <option value="Medium">{t('Medium')}</option>
                <option value="High">{t('High')}</option>
              </select>
            </div>
            <div className="flex min-w-[100px] flex-[1_1_120px] flex-col gap-1">
              <label htmlFor="notes-needs" className={label}>
                {t('Need')}
              </label>
              <input id="notes-needs" type="number" min={0} value={notes.needs} onChange={(event) => set('needs', event.target.value)} className={field} />
            </div>
            <div className="flex min-w-[100px] flex-[1_1_120px] flex-col gap-1">
              <label htmlFor="notes-has" className={label}>
                {t('Has')}
              </label>
              <input id="notes-has" type="number" min={0} value={notes.has} onChange={(event) => set('has', event.target.value)} className={field} />
            </div>
          </div>
        </div>
      </div>

      <footer className="flex shrink-0 justify-end gap-2.5 rounded-b-md border-t border-[#e8e8e8] bg-[#fafafa] px-5 py-3">
        <button
          type="button"
          onClick={onDone}
          className="cursor-pointer rounded border border-[#d5d9d9] bg-[#f0f2f2] px-[18px] py-[7px] text-[13px] text-[#333] hover:bg-[#e3e6e6]"
        >
          {t('Cancel')}
        </button>
        <button
          type="submit"
          disabled={save.isPending}
          className="cursor-pointer rounded bg-linear-to-t from-brand-orange-dark to-brand-orange-light px-[22px] py-[7px] text-[13px] font-semibold text-white hover:from-brand-orange hover:to-brand-orange disabled:opacity-70"
        >
          {t('Save')}
        </button>
      </footer>
    </form>
  );
}
