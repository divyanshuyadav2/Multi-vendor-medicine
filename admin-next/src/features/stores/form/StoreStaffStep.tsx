"use client";

import { useQuery } from "@tanstack/react-query";
import { Eye, Pencil, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { Can } from "@/core/auth";
import { StaffDetailDialog } from "@/features/staff/StaffDetailDialog";
import { StaffFormDialog } from "@/features/staff/StaffFormDialog";
import type { StaffMember } from "@/features/staff/types";
import { Avatar } from "@/shared/ui/Avatar";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { fetchStaffChoices, STORE_FORM_KEY } from "./storeFormApi";
import type { StoreFormValues } from "./storeForm";
import { filterStaff, staffName, staffPhone, toggleAll } from "./staffTable";

const MODULE = "Staff Member";

/**
 * Step 2: which staff members work at this store, picked from a table (picture, position, name, email, phone) with a
 * checkbox on each row, a search box, and buttons to add, change or look at a staff member. Adding and changing open the
 * staff form in a window on this page (as the old admin did), so nothing typed in the store form is lost; a member added
 * there is ticked at once.
 */
export function StoreStaffStep() {
  const { control, getValues, setValue } = useFormContext<StoreFormValues>();
  const [keyword, setKeyword] = useState("");
  const [viewing, setViewing] = useState<StaffMember | null>(null);
  /** The staff window: closed (`undefined`), adding (`null`) or changing a member (their id). */
  const [formFor, setFormFor] = useState<number | null | undefined>(undefined);
  const staff = useQuery({
    queryKey: [STORE_FORM_KEY, "staff"],
    queryFn: ({ signal }) => fetchStaffChoices(signal),
  });
  const shown = useMemo(() => filterStaff(staff.data ?? [], keyword), [staff.data, keyword]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* not the list kit's SearchBox: that is a <form>, and this step already sits inside the store's form */}
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <Input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            placeholder="Search..."
            aria-label="Search staff"
            className="pl-9"
          />
        </div>
        <Can module={MODULE} action="ADD">
          <Button variant="success" onClick={() => setFormFor(null)}>
            <Plus className="size-4" aria-hidden /> Add Staff-Member
          </Button>
        </Can>
      </div>
      <h3 className="text-sm font-semibold">Staff Members</h3>

      {staff.isPending ? (
        <Loader />
      ) : staff.isError ? (
        <p role="alert" className="text-danger">
          The staff members could not be loaded.{" "}
          <button type="button" className="underline" onClick={() => void staff.refetch()}>
            Try again
          </button>
        </p>
      ) : staff.data.length === 0 ? (
        <p className="text-muted">
          There are no active staff members yet. Add one with the button above (it opens in a new
          tab), or assign staff to this store later.
        </p>
      ) : (
        <Controller
          control={control}
          name="staff_ids"
          render={({ field }) => {
            const allShown = shown.length > 0 && shown.every((m) => field.value.includes(m.id));
            return (
              <>
                <div className="max-h-[28rem] overflow-auto rounded-md border border-border">
                  <table className="w-full min-w-[44rem] text-left text-sm">
                    <thead className="sticky top-0 bg-surface-muted">
                      <tr>
                        <th className="w-10 px-3 py-3">
                          <input
                            type="checkbox"
                            aria-label="Select all shown staff"
                            className="size-4 accent-primary"
                            checked={allShown}
                            onChange={(e) =>
                              field.onChange(
                                toggleAll(
                                  field.value,
                                  shown.map((m) => m.id),
                                  e.target.checked,
                                ),
                              )
                            }
                          />
                        </th>
                        <th className="px-3 py-3">S.No</th>
                        <th className="px-3 py-3">Image</th>
                        <th className="px-3 py-3">Employee Position</th>
                        <th className="px-3 py-3">Member Name</th>
                        <th className="px-3 py-3">Email</th>
                        <th className="px-3 py-3">Phone Number</th>
                        <th className="px-3 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.length === 0 && (
                        <tr>
                          <td colSpan={8} className="px-3 py-8 text-center text-muted">
                            No staff member matches your search
                          </td>
                        </tr>
                      )}
                      {shown.map((m, index) => (
                        <tr key={m.id} className="border-t border-border">
                          <td className="px-3 py-2">
                            <input
                              type="checkbox"
                              aria-label={`Select ${staffName(m)}`}
                              className="size-4 accent-primary"
                              checked={field.value.includes(m.id)}
                              onChange={(e) =>
                                field.onChange(
                                  e.target.checked
                                    ? [...field.value, m.id]
                                    : field.value.filter((id) => id !== m.id),
                                )
                              }
                            />
                          </td>
                          <td className="px-3 py-2">{index + 1}</td>
                          <td className="px-3 py-2">
                            <Avatar src={m.image_url} className="size-12" />
                          </td>
                          <td className="px-3 py-2">{m.employee_position_name || "-"}</td>
                          <td className="px-3 py-2">{staffName(m)}</td>
                          <td className="px-3 py-2 break-all">{m.email}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{staffPhone(m)}</td>
                          <td className="px-3 py-2">
                            <div className="flex gap-2">
                              <Can module={MODULE} action="EDIT">
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => setFormFor(m.id)}
                                  aria-label={`Edit ${staffName(m)}`}
                                  title="Edit"
                                >
                                  <Pencil className="size-4" aria-hidden />
                                </Button>
                              </Can>
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => setViewing(m)}
                                aria-label={`View ${staffName(m)}`}
                                title="View"
                              >
                                <Eye className="size-4" aria-hidden />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-sm text-muted" aria-live="polite">
                  {field.value.length} selected of {staff.data.length}
                </p>
              </>
            );
          }}
        />
      )}
      <StaffDetailDialog member={viewing} onClose={() => setViewing(null)} />
      <StaffFormDialog
        staffId={formFor}
        onClose={() => setFormFor(undefined)}
        onSaved={(userId, created) => {
          setFormFor(undefined);
          void staff.refetch();
          // a member added here is meant for this store, so they are ticked
          if (created && userId && !getValues("staff_ids").includes(userId)) {
            setValue("staff_ids", [...getValues("staff_ids"), userId], { shouldDirty: true });
          }
        }}
      />
    </div>
  );
}
