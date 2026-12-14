"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchCategories,
  fetchCustomers,
  fetchDemographics,
  fetchDistricts,
  fetchProducts,
  fetchTownships,
  fetchVendors,
} from "./api";

const MINUTE = 60 * 1000;
const key = (...parts: unknown[]) => ["dashboard", "comparison", ...parts];

/** The lists the filters choose from. They are cached, and the dependent ones wait for what they depend on. */
export const useVendors = (enabled: boolean) =>
  useQuery({
    queryKey: key("vendors"),
    queryFn: ({ signal }) => fetchVendors(signal),
    enabled,
    staleTime: 5 * MINUTE,
  });

/** `parentId` "" is the top level. */
export const useCategories = (parentId: string, enabled = true) =>
  useQuery({
    queryKey: key("categories", parentId),
    queryFn: ({ signal }) => fetchCategories(parentId, signal),
    enabled,
    staleTime: 5 * MINUTE,
  });

export const useCustomers = (vendorIds: string[], enabled = true) =>
  useQuery({
    enabled,
    queryKey: key("customers", vendorIds),
    queryFn: ({ signal }) => fetchCustomers(vendorIds, signal),
    staleTime: MINUTE,
  });

export const useProducts = (vendorIds: string[]) =>
  useQuery({
    queryKey: key("products", vendorIds),
    queryFn: ({ signal }) => fetchProducts(vendorIds, signal),
    staleTime: MINUTE,
  });

export const useDistricts = () =>
  useQuery({
    queryKey: key("districts"),
    queryFn: ({ signal }) => fetchDistricts(signal),
    staleTime: 30 * MINUTE,
  });

export const useTownships = (districtId: string) =>
  useQuery({
    queryKey: key("townships", districtId),
    queryFn: ({ signal }) => fetchTownships(districtId, signal),
    enabled: Boolean(districtId),
    staleTime: 30 * MINUTE,
  });

export const useDemographics = () =>
  useQuery({
    queryKey: key("demographics"),
    queryFn: ({ signal }) => fetchDemographics(signal),
    staleTime: 30 * MINUTE,
  });
