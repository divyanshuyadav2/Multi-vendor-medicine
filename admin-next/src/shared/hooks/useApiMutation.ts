"use client";

import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { unwrapEnvelope } from "@/core/api";
import { notify } from "@/shared/notify/notifier";

interface Envelope {
  status?: boolean;
  success?: boolean;
  message?: string;
}

/**
 * One way to save, delete or update through the API: it throws when the backend answers `status: false`, shows the
 * backend's message as a toast, and refreshes the lists that changed. Angular repeated this block (subscribe,
 * check `response.status`, Swal, reload) in every form and every delete.
 *
 * The result shows as the pop-up the old admin used (SweetAlert). A feature whose old screen used the snackbar passes
 * `feedback: "toast"` to get the small corner message instead.
 */
export function useApiMutation<TInput, TResponse extends Envelope>({
  run,
  refresh = [],
  successMessage,
  feedback = "alert",
  onDone,
}: {
  run: (input: TInput) => Promise<TResponse>;
  /** Query keys to refetch afterwards (e.g. `["attributes"]`). */
  refresh?: QueryKey[];
  /** Overrides the backend's message. */
  successMessage?: string;
  /** `alert`: a SweetAlert pop-up (the default). `toast`: a message in the corner. */
  feedback?: "alert" | "toast";
  onDone?: (response: TResponse) => void;
}) {
  const queryClient = useQueryClient();
  const say = feedback === "toast" ? notify.toast : notify;
  return useMutation({
    mutationFn: async (input: TInput) => unwrapEnvelope(await run(input)),
    onSuccess: (response) => {
      say.success(successMessage ?? response.message ?? "Saved.");
      // Refresh in the background and finish at once: a dialog should close on success, not after the list reloads.
      refresh.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
      onDone?.(response);
    },
    onError: (error) => say.error(error),
  });
}
