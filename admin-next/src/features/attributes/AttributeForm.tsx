"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { ATTRIBUTES_KEY, fetchAttribute, saveAttribute } from "./api";

const schema = z.object({ attribute_name: z.string().trim().min(1, "Attribute name is required") });
type Values = z.infer<typeof schema>;

/** Add (no id) or edit (with id) an attribute. One form for both, as in Angular. */
export function AttributeForm({ attributeId }: { attributeId?: number }) {
  const router = useRouter();
  const editing = attributeId !== undefined;
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { attribute_name: "" } });

  const existing = useQuery({
    queryKey: [ATTRIBUTES_KEY, "one", attributeId],
    queryFn: ({ signal }) => fetchAttribute(attributeId!, signal),
    enabled: editing,
  });
  useEffect(() => {
    if (existing.data) reset({ attribute_name: existing.data.attribute_name });
  }, [existing.data, reset]);

  const save = useApiMutation({
    run: saveAttribute,
    refresh: [[ATTRIBUTES_KEY]],
    onDone: () => router.push("/attribute/attribute-list"),
  });

  const title = editing ? "Edit Attribute" : "Add Attribute";
  return (
    <>
      {(save.isPending || (editing && existing.isPending)) && <Loader />}
      <PageTitle
        title="Attribute"
        breadcrumbs={[
          { label: "Attribute", href: "/attribute/attribute-list" },
          { label: title, active: true },
        ]}
      />
      <Card>
        <CardBody>
          <h2 className="text-base">Basic Information</h2>
          <p className="mb-4 text-muted">Fill all information below</p>
          {editing && existing.isSuccess && !existing.data ? (
            <p role="alert" className="text-danger">
              This attribute was not found. It may have been deleted.
            </p>
          ) : (
            <form
              noValidate
              onSubmit={handleSubmit((v) =>
                save.mutate({ id: attributeId, name: v.attribute_name }),
              )}
              className="max-w-xl space-y-4"
            >
              <Field label="Attribute Name" required error={errors.attribute_name?.message}>
                <Input placeholder="Attribute Name" {...register("attribute_name")} />
              </Field>
              <Button type="submit" variant="navy" disabled={save.isPending}>
                {title}
              </Button>
            </form>
          )}
        </CardBody>
      </Card>
    </>
  );
}
