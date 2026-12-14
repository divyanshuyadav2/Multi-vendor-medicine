/**
 * Popups (success / error / confirm) and small toasts. Wraps SweetAlert2,
 * the library the Angular app used, loaded lazily to keep it out of the
 * initial bundle.
 */

const BRAND_ORANGE = '#006a63';

type Icon = 'success' | 'error' | 'warning' | 'info';

/**
 * Modal <dialog>s sit in the browser's top layer and make the rest of the
 * page inert, so a popup appended to <body> would be hidden and unclickable.
 * Mount it inside the top-most open dialog instead.
 */
function popupTarget(): HTMLElement {
  const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
  return dialogs[dialogs.length - 1] ?? document.body;
}

async function swal() {
  return (await import('sweetalert2')).default;
}

async function fire(icon: Icon, title: string, text?: string) {
  const Swal = await swal();
  await Swal.fire({
    icon,
    title,
    text,
    target: popupTarget(),
    confirmButtonColor: BRAND_ORANGE,
    timer: icon === 'success' ? 2500 : undefined,
    timerProgressBar: icon === 'success',
  });
}

/** Non-blocking message at the bottom of the screen (Angular: SnackbarService). */
async function toast(message: string, icon: Icon = 'success') {
  const Swal = await swal();
  void Swal.fire({
    toast: true,
    position: 'bottom',
    icon,
    title: message,
    target: popupTarget(),
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
  });
}

/** Resolves `true` when the user confirms. */
async function confirm(title: string, text: string, confirmLabel = 'Yes', cancelLabel = 'Cancel') {
  const Swal = await swal();
  const result = await Swal.fire({
    icon: 'warning',
    title,
    text,
    target: popupTarget(),
    showCancelButton: true,
    confirmButtonText: confirmLabel,
    cancelButtonText: cancelLabel,
    confirmButtonColor: BRAND_ORANGE,
    reverseButtons: true,
    focusCancel: true,
  });
  return result.isConfirmed;
}

export const notify = {
  success: (message: string, title = 'Success') => fire('success', title, message),
  error: (message: string, title = 'Error') => fire('error', title, message),
  warning: (message: string, title = 'Warning') => fire('warning', title, message),
  info: (message: string, title = 'Info') => fire('info', title, message),
  toast,
  confirm,
};
