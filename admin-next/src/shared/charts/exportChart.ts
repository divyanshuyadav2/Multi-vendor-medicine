import { downloadText } from "@/shared/utils/download";

export type ChartFormat = "svg" | "png" | "pdf" | "csv";

function stamp(name: string, extension: string) {
  return `${name}_${Date.now()}.${extension}`;
}

function save(url: string, filename: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** A CSV cell: quoted when it holds a comma, a quote or a line break, and a formula is written as text. */
export function csvCell(value: string | number): string {
  const text = String(value);
  const safe = /^[=+\-@]/.test(text) && Number.isNaN(Number(text)) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: (string | number)[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

async function pngOf(chartId: string): Promise<string> {
  const { default: ApexCharts } = await import("apexcharts");
  const result = (await ApexCharts.exec(chartId, "dataURI")) as { imgURI: string } | undefined;
  if (!result?.imgURI) throw new Error("The chart is not drawn yet.");
  return result.imgURI;
}

/**
 * Saves a drawn chart (Angular `downloadChart`): the picture as SVG, PNG or a PDF page, or the numbers as CSV.
 * `rows` is what a CSV holds; the others are taken from the drawn chart with that element id.
 */
export async function exportChart(
  chartId: string,
  format: ChartFormat,
  name: string,
  rows: (string | number)[][],
) {
  if (format === "csv") return downloadText(stamp(name, "csv"), `﻿${toCsv(rows)}`);
  if (format === "svg") {
    const svg = document.querySelector(`#${chartId} svg`);
    if (!svg) throw new Error("The chart is not drawn yet.");
    const text = new XMLSerializer().serializeToString(svg);
    return downloadText(stamp(name, "svg"), text, "image/svg+xml");
  }
  const png = await pngOf(chartId);
  if (format === "png") return save(png, stamp(name, "png"));
  const { jsPDF } = await import("jspdf");
  const size = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.width, height: image.height });
    image.onerror = () => reject(new Error("The chart could not be saved."));
    image.src = png;
  });
  const width = 210;
  const height = (size.height * width) / size.width;
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: [width, height] });
  pdf.addImage(png, "PNG", 0, 0, width, height);
  pdf.save(stamp(name, "pdf"));
}
