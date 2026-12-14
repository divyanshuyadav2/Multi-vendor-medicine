import { unwrapEnvelope } from "@/core/api";
import { AUTH_ENDPOINTS } from "@/core/api/endpoints";
import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type {
  ChangePasswordValues,
  Membership,
  PendingPlan,
  Plan,
  PlanEditValues,
  PlanPreview,
  PlanValues,
  ProfileValues,
} from "./accountForm";

interface Answer {
  status?: boolean;
  message?: string;
}

/** The signed-in person changes their own password (their other sessions end; this one stays). */
export async function changePassword(values: ChangePasswordValues) {
  return unwrapEnvelope(await http.post<Answer>(AUTH_ENDPOINTS.changePassword, values));
}

export interface SavedProfile {
  first_name: string;
  last_name: string;
  image_name: string | null;
  dir_name: string | null;
  profile_image: string | null;
}

/** The signed-in person changes their own name and picture (the server only ever changes the caller). */
export async function saveProfile(values: ProfileValues) {
  return unwrapEnvelope(
    await http.post<Answer & { profile: SavedProfile }>("account/profile", {
      first_name: values.first_name,
      last_name: values.last_name,
      image_name: values.image?.image_name ?? "",
      dir_name: values.image?.dir_name ?? "",
    }),
  );
}

/** Query key of the plans, so adding or changing one refreshes the list. */
export const PLANS_KEY = "membership-plans";

export async function fetchPlans(signal?: AbortSignal): Promise<Plan[]> {
  const res = unwrapEnvelope(
    await http.get<Answer & { data?: Plan[] }>("admin/get-all-plans", { signal }),
  );
  return res.data ?? [];
}

export async function addPlan(values: PlanValues) {
  return unwrapEnvelope(await http.post<Answer>("admin/add-plan", values));
}

export async function updatePlan(input: { plan: Plan; values: PlanEditValues }) {
  return unwrapEnvelope(
    await http.post<Answer>("admin/update-plan", {
      plan_id: input.plan.id,
      nickname: input.values.nickname,
      active: input.values.active,
    }),
  );
}

// ---- the vendor's membership ----

export const MEMBERSHIP_KEY = "membership";
export const SUBSCRIPTIONS_KEY = "subscriptions";

/** The membership in force (a staff member sees their vendor's) and the plan change planned for its end. */
export async function fetchMembership(signal?: AbortSignal) {
  const res = unwrapEnvelope(
    await http.get<Answer & { data?: Membership | null; pending_plan?: PendingPlan | null }>(
      "admin/current-subscription",
      { signal },
    ),
  );
  return { membership: res.data ?? null, pending: res.pending_plan ?? null };
}

/** The plans a vendor can choose (the active ones). */
export async function fetchChoosablePlans(signal?: AbortSignal): Promise<Plan[]> {
  const res = unwrapEnvelope(await http.get<Answer & { data?: Plan[] }>("admin/plans", { signal }));
  return res.data ?? [];
}

export async function fetchPreview(planId: string, signal?: AbortSignal): Promise<PlanPreview> {
  const res = unwrapEnvelope(
    await http.get<Answer & { data: PlanPreview }>("admin/subscription-preview", {
      params: { plan_id: planId },
      signal,
    }),
  );
  return res.data;
}

/** Take a plan, or change to another one, paying with a saved card. */
export async function subscribeToPlan(input: { planId: string; paymentMethod: string }) {
  return unwrapEnvelope(
    await http.post<Answer>("admin/subscription", {
      plan_id: input.planId,
      payment_method: input.paymentMethod,
    }),
  );
}

export async function cancelMembership(subscriptionId: string) {
  return unwrapEnvelope(
    await http.post<Answer>("admin/cancel-subscription", { subscription_id: subscriptionId }),
  );
}

export async function cancelPlannedChange() {
  return unwrapEnvelope(await http.post<Answer>("admin/cancel-planned-plan-change", {}));
}

/** The subscriptions list: a vendor's own (staff see their vendor's); the admin sees the country's vendors'. */
export const fetchSubscriptions = legacyListFetcher<Membership>("admin/subscription-list", {
  alphabet: true,
});
