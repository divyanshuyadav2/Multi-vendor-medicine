"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { Field } from "@/shared/forms/Field";
import { RichTextEditor } from "@/shared/forms/RichTextEditor";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { slugFromTitle } from "@/shared/utils/htmlText";
import { CMS_KEY, createCmsPage, fetchCmsPages, updateCmsPage } from "./api";
import { cmsSchema, type CmsFormValues } from "./cmsForm";

/** Write a page, or change one (`pageId`). The old form passed the whole page in the address; here it is an id. */
export function CmsForm({ pageId }: { pageId?: number }) {
  const router = useRouter();
  const editing = pageId !== undefined;
  const existing = useQuery({
    queryKey: [CMS_KEY],
    queryFn: ({ signal }) => fetchCmsPages(signal),
    enabled: editing,
  });
  const page = existing.data?.find((p) => p.id === pageId);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm<CmsFormValues>({
    resolver: zodResolver(cmsSchema),
    mode: "onChange",
    defaultValues: { title: "", page: "", content: "" },
  });
  const loaded = useRef(false);
  useEffect(() => {
    if (page && !loaded.current) {
      loaded.current = true;
      reset({ title: page.title, page: page.page, content: page.content });
    }
  }, [page, reset]);

  const done = () => router.push("/cms/cms-pages-list");
  const save = useApiMutation({
    run: (v: CmsFormValues) =>
      editing
        ? updateCmsPage({ id: pageId, title: v.title, content: v.content })
        : createCmsPage(v),
    refresh: [[CMS_KEY]],
    onDone: done,
  });
  const submit = handleSubmit(
    (values) => save.mutate(values),
    () => notify.error("Please fill in the required fields"),
  );

  if (editing && existing.isSuccess && !page)
    return (
      <p role="alert" className="text-danger">
        This page was not found.
      </p>
    );

  return (
    <>
      {(save.isPending || (editing && existing.isPending)) && <Loader />}
      <PageTitle
        title="CMS"
        breadcrumbs={[
          { label: "CMS Pages" },
          { label: editing ? "Edit Page" : "Create Page", active: true },
        ]}
      />
      <Card>
        <CardBody>
          <form noValidate onSubmit={(e) => e.preventDefault()} className="max-w-4xl space-y-5">
            <Field label="Title" required error={errors.title?.message}>
              <Input
                placeholder="Title"
                {...register("title", {
                  // a new page's address follows the title until it is typed by hand
                  onChange: (e) =>
                    !editing &&
                    !dirtyFields.page &&
                    setValue("page", slugFromTitle(e.target.value), { shouldValidate: true }),
                })}
              />
            </Field>
            <Field
              label="Page address"
              required
              hint={
                editing
                  ? "The address of a page cannot be changed."
                  : "Letters, numbers, dashes and underscores. The storefront finds the page by it."
              }
              error={errors.page?.message}
            >
              <Input placeholder="about_us" disabled={editing} {...register("page")} />
            </Field>
            <Field label="Content" required error={errors.content?.message}>
              <Controller
                control={control}
                name="content"
                render={({ field }) => (
                  <RichTextEditor
                    label="Content"
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Write the page here…"
                    invalid={!!errors.content}
                  />
                )}
              />
            </Field>
            <div className="flex gap-2">
              <Button variant="navy" onClick={submit} disabled={save.isPending}>
                {editing ? "Update" : "Submit"}
              </Button>
              <Button variant="secondary" onClick={done}>
                Cancel
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </>
  );
}
