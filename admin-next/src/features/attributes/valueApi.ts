import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { AttributeValueRow } from "./types";

/** One list per attribute, so each has its own cache entry (and saving refreshes just that list). */
export const valuesKey = (attributeId: number) => `attribute-values-${attributeId}`;

const ENDPOINT = {
  list: "product/attribute/value/list",
  create: "product/attribute/value/create",
  update: (id: number) => `product/attribute/value/update/${id}`,
  remove: (id: number) => `product/attribute/value/delete/${id}`,
} as const;

interface Envelope {
  status: boolean;
  message?: string;
}

export const fetchValues = (attributeId: number) =>
  legacyListFetcher<AttributeValueRow>(ENDPOINT.list, { extra: { attribute_id: attributeId } });

export interface ValueInput {
  id?: number;
  attributeId: number;
  name: string;
}

export const saveValue = ({ id, attributeId, name }: ValueInput) =>
  http.post<Envelope>(id ? ENDPOINT.update(id) : ENDPOINT.create, {
    attribute_id: attributeId,
    attribute_value_name: name,
  });

export const deleteValue = (id: number) => http.delete<Envelope>(ENDPOINT.remove(id));
