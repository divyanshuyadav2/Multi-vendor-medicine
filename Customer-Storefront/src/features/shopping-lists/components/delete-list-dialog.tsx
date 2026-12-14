'use client';

import { DialogShell } from '@/components/ui/dialog-shell';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { useDeleteShoppingList } from '../hooks';
import { titleCase } from '../utils';

interface DeleteListDialogProps {
  /** The list to delete; null = closed. */
  list: { id: number; name: string } | null;
  onClose: () => void;
  onDeleted?: (listId: number) => void;
}

/** "Are you sure you want to delete "X"?" Yes / No (Angular: CreateShoppingListComponent type "delete"). */
export function DeleteListDialog({ list, onClose, onDeleted }: DeleteListDialogProps) {
  const t = useT();
  const remove = useDeleteShoppingList();
  const name = titleCase(list?.name);

  const onYes = () => {
    if (!list) return;
    remove.mutate(list.id, {
      onSuccess: () => {
        // Angular: `List ${Name} successfully deleted`
        void notify.toast(`${t('List')} ${name} ${t('successfully deleted')}`);
        onDeleted?.(list.id);
        onClose();
      },
      // Angular closed the dialog without a message when the delete failed.
      onError: onClose,
    });
  };

  return (
    <DialogShell
      open={list !== null}
      onClose={onClose}
      label={t('Delete List')}
      className="inset-0 m-auto h-fit w-[500px] max-w-[calc(100vw-32px)] rounded p-6 shadow-2xl"
    >
      <p className="text-[23px] leading-snug text-ink">
        {t('Are you sure you want to delete')} <strong>&quot;{name}&quot;?</strong>
      </p>
      <div className="mt-4 flex gap-2.5">
        <button
          type="button"
          onClick={onYes}
          disabled={remove.isPending}
          className="inline-flex h-[43px] w-[106px] cursor-pointer items-center justify-center gap-2 rounded bg-brand-orange font-semibold text-white shadow-md disabled:opacity-70"
        >
          {t('Yes')}
          {remove.isPending && <Spinner className="size-4" />}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-[43px] w-[100px] cursor-pointer rounded bg-white font-medium text-ink shadow-md hover:bg-neutral-50"
        >
          {t('No')}
        </button>
      </div>
    </DialogShell>
  );
}
