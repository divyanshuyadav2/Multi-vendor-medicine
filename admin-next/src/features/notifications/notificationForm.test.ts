import { describe, expect, it } from "vitest";
import {
  buildBroadcastPayload,
  emptyNotification,
  MAX_RECIPIENTS,
  MESSAGE_MAX,
  notificationSchema,
  sendsToCustomers,
  TITLE_MAX,
  type NotificationFormValues,
} from "./notificationForm";

const valid = (over: Partial<NotificationFormValues> = {}): NotificationFormValues => ({
  ...emptyNotification(true),
  title: "Monsoon offer",
  message: "Flat 10% off on all medicines this week.",
  ...over,
});
const problems = (v: NotificationFormValues) => {
  const r = notificationSchema.safeParse(v);
  return r.success
    ? {}
    : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
};
const customers = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `C${i}` }));

describe("send notification form validation", () => {
  it("accepts a complete form", () => {
    expect(problems(valid())).toEqual({});
  });

  it("requires the title and the message (spaces alone do not count)", () => {
    expect(problems(emptyNotification(true))).toEqual({
      title: "Title is required",
      message: "Message is required",
    });
    expect(problems(valid({ title: "   ", message: "  " }))).toEqual({
      title: "Title is required",
      message: "Message is required",
    });
  });

  it("limits the title to 100 and the message to 255 characters", () => {
    expect(problems(valid({ title: "a".repeat(TITLE_MAX) }))).toEqual({});
    expect(problems(valid({ title: "a".repeat(TITLE_MAX + 1) })).title).toBe(
      "Title can be at most 100 characters",
    );
    expect(problems(valid({ message: "a".repeat(MESSAGE_MAX) }))).toEqual({});
    expect(problems(valid({ message: "a".repeat(MESSAGE_MAX + 1) })).message).toBe(
      "Message can be at most 255 characters",
    );
  });

  it("needs at least one customer for the selected audience, and at most 500", () => {
    expect(problems(valid({ audience: "selected" })).customers).toBe(
      "Select at least one customer",
    );
    expect(problems(valid({ audience: "selected", customers: customers(1) }))).toEqual({});
    expect(problems(valid({ audience: "selected", customers: customers(MAX_RECIPIENTS) }))).toEqual(
      {},
    );
    expect(
      problems(valid({ audience: "selected", customers: customers(MAX_RECIPIENTS + 1) })).customers,
    ).toBe("You can select at most 500 customers");
    // the list does not matter when everyone gets it
    expect(problems(valid({ audience: "all" }))).toEqual({});
  });

  it("needs a store for the followers audience", () => {
    expect(problems(valid({ audience: "followers" })).store_id).toBe("Store is required");
    expect(problems(valid({ audience: "followers", store_id: "7" }))).toEqual({});
  });

  it("starts admins on all customers and retailers on followers, preselecting a single store", () => {
    expect(emptyNotification(true).audience).toBe("all");
    const one = [{ store_id: 7, store_name: "Apollo Pharmacy", follower_count: 3 }];
    expect(emptyNotification(false, one)).toMatchObject({ audience: "followers", store_id: "7" });
    const two = [...one, { store_id: 8, store_name: "MedPlus", follower_count: 1 }];
    expect(emptyNotification(false, two).store_id).toBe("");
  });
});

describe("who sends to customers directly", () => {
  it("is an admin or a sub admin; vendors and staff send to their store's followers", () => {
    expect(sendsToCustomers("admin")).toBe(true);
    expect(sendsToCustomers("sub_admin")).toBe(true);
    for (const other of ["vendor", "staff", "user", "", null, undefined]) {
      expect(sendsToCustomers(other), String(other)).toBe(false);
    }
  });
});

describe("the send body", () => {
  it("holds only what the audience needs", () => {
    expect(buildBroadcastPayload(valid({ title: "  Hi ", message: " There " }))).toEqual({
      title: "Hi",
      message: "There",
      audience: "all",
    });
    expect(
      buildBroadcastPayload(
        valid({ audience: "selected", customers: customers(2), store_id: "9" }),
      ),
    ).toEqual({
      title: "Monsoon offer",
      message: "Flat 10% off on all medicines this week.",
      audience: "selected",
      customer_ids: [1, 2],
    });
    expect(
      buildBroadcastPayload(
        valid({ audience: "followers", store_id: "7", customers: customers(2) }),
      ),
    ).toEqual({
      title: "Monsoon offer",
      message: "Flat 10% off on all medicines this week.",
      audience: "followers",
      store_id: 7,
    });
  });
});
