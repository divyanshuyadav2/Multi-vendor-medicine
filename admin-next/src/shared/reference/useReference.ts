"use client";

import { useQuery } from "@tanstack/react-query";
import { http } from "@/core/auth";
import { REFERENCE_ENDPOINTS } from "./endpoints";

export interface RefOption {
  id: number;
  name: string;
}
interface RefResponse {
  status: boolean;
  records: RefOption[];
}

const HOUR = 60 * 60 * 1000;

/** Countries rarely change, so they are fetched once and cached (Angular re-fetched in every form). */
export function useCountries() {
  return useQuery({
    queryKey: ["reference", "countries"],
    queryFn: async ({ signal }) =>
      (await http.get<RefResponse>(REFERENCE_ENDPOINTS.countries, { signal })).records ?? [],
    staleTime: HOUR,
  });
}

/** States of one country. Not fetched until a country is chosen. */
export function useStates(countryId: number | string | null | undefined) {
  return useQuery({
    queryKey: ["reference", "states", String(countryId)],
    queryFn: async ({ signal }) =>
      (
        await http.get<RefResponse>(REFERENCE_ENDPOINTS.states, {
          params: { country_id: countryId },
          signal,
        })
      ).records ?? [],
    enabled: Boolean(countryId),
    staleTime: HOUR,
  });
}
