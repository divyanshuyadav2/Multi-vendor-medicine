"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Field } from "@/shared/forms/Field";
import { RichTextEditor } from "@/shared/forms/RichTextEditor";
import { requiredRichText } from "@/shared/forms/richTextSchema";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { ImageUploader } from "@/shared/upload/ImageUploader";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { Switch } from "@/shared/ui/Switch";
import { Textarea } from "@/shared/ui/Textarea";
import {
  CATEGORIES_KEY,
  fetchCategory,
  saveCategory,
  uploadCategoryImage,
} from "./api";
import { ParentCategoryPicker } from "./ParentCategoryPicker";

const schema = z.object({
  /** The chosen parents from the top down; the last one is the parent. */
  parent_path: z.array(z.number()),
  category_name: z.string().trim().min(1, "Category Name is required").max(255),
  attribute_id: z.array(z.number()),
  status: z.boolean(),
  features: z.array(z.object({ value: z.string() })),
  meta_title: z.string().trim().min(1, "Meta Title is required"),
  meta_keywords: z.string().trim().min(1, "Meta Keywords is required"),
  meta_description: z.string().trim().min(1, "Meta Description is required"),
  description: requiredRichText("Description", { max: 1000 }),
  image_name: z.string().min(1, "Category image is required"),
  dir_name: z.string(),
  image_url: z.string(),
});
type Values = z.infer<typeof schema>;

const EMPTY: Values = {
  parent_path: [],
  category_name: "",
  attribute_id: [],
  status: true,
  features: [{ value: "" }],
  meta_title: "",
  meta_keywords: "",
  meta_description: "",
  description: "",
  image_name: "",
  dir_name: "",
  image_url: "",
};

/**
 * Add (no id) or edit (with id) a category. One form for both, as in Angular. On the category tree screen it is
 * `embedded` next to the tree: no page title, a Cancel button, and `onDone` instead of going back to the list.
 */
export function CategoryForm({
  categoryId,
  parentPath = [],
  embedded = false,
  onDone,
}: {
  categoryId?: number;
  /** The parents to start with when adding under a category. */
  parentPath?: number[];
  embedded?: boolean;
  onDone?: () => void;
}) {
  const router = useRouter();
  const editing = categoryId !== undefined;
  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { ...EMPTY, parent_path: parentPath },
  });
  const features = useFieldArray({ control, name: "features" });

  const existing = useQuery({
    queryKey: [CATEGORIES_KEY, "one", categoryId],
    queryFn: ({ signal }) => fetchCategory(categoryId!, signal),
    enabled: editing,
  });

  useEffect(() => {
    const c = existing.data;
    if (!c) return;
    reset({
      parent_path: [...(c.parent ?? [])].reverse().map((p) => p.id), // top first
      category_name: c.category_name,
      attribute_id: c.attribute_id,
      status: c.status === 1,
      features: c.features.length ? c.features.map((value) => ({ value })) : [{ value: "" }],
      meta_title: c.meta_title ?? "",
      meta_keywords: c.meta_keywords.join(", "),
      meta_description: c.meta_description ?? "",
      description: c.description,
      image_name: c.image_name,
      dir_name: c.dir_name,
      image_url: c.image_url ?? "",
    });
  }, [existing.data, reset]);

  const save = useApiMutation({
    run: saveCategory,
    refresh: [[CATEGORIES_KEY]],
    onDone: () => (onDone ? onDone() : router.push("/category/category-list")),
  });

  const onSubmit = handleSubmit((v) =>
    save.mutate({
      id: categoryId,
      payload: {
        category_name: v.category_name,
        parent_id: v.parent_path.at(-1) ?? 0,
        attribute_id: v.attribute_id,
        status: v.status,
        description: v.description,
        features: v.features.map((f) => f.value.trim()).filter(Boolean),
        meta_title: v.meta_title,
        meta_keywords: v.meta_keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        meta_description: v.meta_description,
        image_name: v.image_name,
        dir_name: v.dir_name,
      },
    }),
  );

  const title = editing ? "Edit Category" : "Add Category";
  const imageUrl = useWatch({ control, name: "image_url" });
  return (
    <>
      {(save.isPending || (editing && existing.isPending)) && <Loader />}
      {!embedded && (
        <PageTitle
          title="Category"
          breadcrumbs={[
            { label: "Category", href: "/category/category-list" },
            { label: title, active: true },
          ]}
        />
      )}
      <FormShell embedded={embedded}>
        {editing && existing.isSuccess && !existing.data ? (
          <p role="alert" className="text-danger">
            This category was not found. It may have been deleted.
          </p>
        ) : (
          <form noValidate onSubmit={onSubmit} className="max-w-3xl space-y-5">
            <Controller
              control={control}
              name="parent_path"
              render={({ field }) => (
                <ParentCategoryPicker
                  path={field.value}
                  onChange={field.onChange}
                  exclude={categoryId}
                />
              )}
            />

            <Field label="Category Name" required error={errors.category_name?.message}>
              <Input placeholder="Category Name" {...register("category_name")} />
            </Field>

            <fieldset>
              <legend className="mb-1 text-sm font-medium text-heading">Add features</legend>
              <div className="space-y-2">
                {features.fields.map((f, i) => (
                  <div key={f.id} className="flex gap-2">
                    <Input
                      aria-label={`Feature ${i + 1}`}
                      placeholder="Feature"
                      {...register(`features.${i}.value`)}
                    />
                    {features.fields.length > 1 && (
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        aria-label={`Remove feature ${i + 1}`}
                        onClick={() => features.remove(i)}
                      >
                        <X className="size-4" aria-hidden />
                      </Button>
                    )}
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => features.append({ value: "" })}
                  className="rounded-full bg-sidebar px-4 text-white hover:bg-sidebar/90"
                >
                  Add more
                </Button>
              </div>
            </fieldset>

            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <label className="flex items-center gap-3 text-sm font-medium text-heading">
                  Status
                  <Switch label="Status" checked={field.value} onCheckedChange={field.onChange} />
                </label>
              )}
            />

            <Field label="Meta Title" required error={errors.meta_title?.message}>
              <Input placeholder="Meta Title" {...register("meta_title")} />
            </Field>
            <Field
              label="Meta Keywords"
              required
              hint="Separate keywords with commas"
              error={errors.meta_keywords?.message}
            >
              <Input placeholder="Meta Keywords" {...register("meta_keywords")} />
            </Field>
            <Field label="Meta Description" required error={errors.meta_description?.message}>
              <Textarea placeholder="Meta Description" {...register("meta_description")} />
            </Field>
            <Field label="Description" required error={errors.description?.message}>
              <Controller
                control={control}
                name="description"
                render={({ field }) => (
                  <RichTextEditor
                    label="Description"
                    placeholder="Description"
                    value={field.value}
                    onChange={field.onChange}
                    invalid={!!errors.description}
                  />
                )}
              />
            </Field>

            <div>
              <p className="mb-1 text-sm font-medium text-heading">
                Category Image <span className="text-danger">*</span>
              </p>
              <ImageUploader
                value={imageUrl ? [imageUrl] : []}
                maxFiles={1}
                upload={async (file) => {
                  const saved = await uploadCategoryImage(file);
                  setValue("image_name", saved.image_name, { shouldValidate: true });
                  setValue("dir_name", saved.dir_name);
                  setValue("image_url", saved.url);
                  return saved.url;
                }}
                onChange={(urls) => {
                  if (urls.length) return; // set by the upload above
                  setValue("image_name", "", { shouldValidate: true });
                  setValue("dir_name", "");
                  setValue("image_url", "");
                }}
              />
              {errors.image_name && (
                <p role="alert" className="mt-1 text-sm text-danger">
                  {errors.image_name.message}
                </p>
              )}
            </div>

            {/* as in the old form: a line, then small buttons on the right (Add in the navy, Cancel in grey) */}
            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="submit"
                size="sm"
                disabled={save.isPending}
                className="bg-sidebar text-white hover:bg-sidebar/90"
              >
                {editing ? "Update" : "Add"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => (onDone ? onDone() : router.push("/category/category-list"))}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </FormShell>
    </>
  );
}

/** The card and heading around the form. Embedded in the tree screen, that screen supplies its own. */
function FormShell({ embedded, children }: { embedded: boolean; children: React.ReactNode }) {
  if (embedded) return <>{children}</>;
  return (
    <Card>
      <CardBody>
        <h2 className="text-base">Basic Information</h2>
        <p className="mb-4 text-muted">Fill all information below</p>
        {children}
      </CardBody>
    </Card>
  );
}
