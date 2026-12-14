"use client";

import { useQuery } from "@tanstack/react-query";
import { Download, FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Alert } from "@/shared/ui/Alert";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { Field } from "@/shared/forms/Field";
import { BulkImagesStep } from "./BulkImagesStep";
import { fetchStoreChoices, fetchTemplateUrl, importProducts, PRODUCT_FORM_KEY } from "./formApi";
import type { ImportResult } from "./types";

const ACCEPT = {
  "text/csv": [".csv"],
  "text/plain": [".txt"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
};

/** Bulk product upload: pick a store, upload a CSV or Excel file, then give the imported products their pictures. */
export function BulkUploadPage() {
  const [storeId, setStoreId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [downloading, setDownloading] = useState<"csv" | "excel" | null>(null);

  const stores = useQuery({
    queryKey: [PRODUCT_FORM_KEY, "stores"],
    queryFn: ({ signal }) => fetchStoreChoices(signal),
  });
  const [importing, setImporting] = useState(false);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: ACCEPT,
    multiple: false,
    onDropAccepted: (files) => setFile(files[0] ?? null),
    onDropRejected: () => notify.toast.error("Only CSV and Excel files (.csv, .xlsx) are allowed"),
  });

  async function sample(kind: "csv" | "excel") {
    setDownloading(kind);
    try {
      // A link click works after the await; window.open would be blocked as a popup.
      const link = document.createElement("a");
      link.href = await fetchTemplateUrl(kind);
      link.download = "";
      document.body.append(link);
      link.click();
      link.remove();
    } catch (error) {
      notify.toast.error(error);
    } finally {
      setDownloading(null);
    }
  }

  async function onUpload() {
    setSubmitted(true);
    if (!storeId) return;
    if (!file) return notify.toast.error("Please select a file to import");
    // The answer is shown on the page whatever its status: it lists the rejected lines.
    setImporting(true);
    try {
      const response = await importProducts(Number(storeId), file);
      setResult(response);
      (response.status ? notify.toast.success : notify.toast.error)(response.message);
    } catch (error) {
      notify.toast.error(error);
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      {(stores.isPending || importing) && <Loader />}
      <PageTitle
        title="Bulk Product Upload"
        breadcrumbs={[
          { label: "Product", href: "/product/product-list" },
          { label: "Bulk Upload", active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Field
              label="Select Store"
              required
              error={submitted && !storeId ? "Store Name is required" : undefined}
              className="min-w-64 flex-1"
            >
              <NativeSelect
                wrapperClassName="block"
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
              >
                <option value="">Select Store</option>
                {(stores.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.store_name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="flex gap-2">
              {(["csv", "excel"] as const).map((kind) => (
                <Button
                  key={kind}
                  type="button"
                  variant={kind === "csv" ? "outline-primary" : "outline-success"}
                  size="sm"
                  disabled={downloading !== null}
                  onClick={() => sample(kind)}
                >
                  <Download className="size-4" aria-hidden />
                  {downloading === kind
                    ? "Downloading..."
                    : `Download Sample ${kind === "csv" ? "CSV" : "Excel"}`}
                </Button>
              ))}
            </div>
          </div>

          <div
            {...getRootProps()}
            className={`flex min-h-32 cursor-pointer items-center justify-center gap-2 rounded-[40px] border-2 border-dotted border-primary p-6 text-center ${
              isDragActive ? "bg-primary/5" : ""
            }`}
          >
            <input {...getInputProps()} aria-label="Select file to import" />
            {file ? (
              <p className="flex items-center gap-2 text-foreground">
                <FileSpreadsheet className="size-5 text-success" aria-hidden /> {file.name}
                <button
                  type="button"
                  className="text-danger hover:underline"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                >
                  Remove
                </button>
              </p>
            ) : (
              <p className="flex flex-wrap items-baseline justify-center gap-x-2 text-lg">
                <span className="text-primary">Drag and drop or</span>
                <span className="text-info underline-offset-2 hover:underline">Browse Files</span>
                <small className="text-sm text-muted">
                  Only CSV and Excel files (.csv, .xlsx) are allowed
                </small>
              </p>
            )}
          </div>
          <div className="flex justify-center">
            <Button
              className="bg-sidebar text-white hover:bg-sidebar/90"
              onClick={onUpload}
              disabled={importing}
            >
              Save Changes
            </Button>
          </div>

          {result && (
            <div className="space-y-3">
              <Alert tone={result.status ? "success" : "error"}>{result.message}</Alert>
              {result.validation_errors.length > 0 && (
                <ul className="list-inside list-disc space-y-1 text-danger">
                  {result.validation_errors.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </CardBody>
      </Card>
      {result && result.data.length > 0 && (
        <BulkImagesStep key={result.data.map((p) => p.id).join("-")} products={result.data} />
      )}
    </>
  );
}
