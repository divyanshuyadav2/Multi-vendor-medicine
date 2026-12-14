import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse, RecordsResponse } from '@/lib/api/types';
import type { Address, AddressPayload, Country, State } from './types';

interface SaveAddressResponse extends ApiResponse {
  /** Set by address/create. */
  address_id?: number | string;
  data?: { id?: number | string } | null;
}

export interface SavedAddress {
  /** The created or updated address id. */
  id: number;
  message: string;
}

export const addressApi = {
  list: async (): Promise<Address[]> => {
    const res = await api.get<RecordsResponse<Address[]>>(ENDPOINTS.address.list);
    return Array.isArray(res.records) ? res.records : [];
  },

  create: async (body: AddressPayload): Promise<SavedAddress> => {
    const res = await api.post<SaveAddressResponse>(ENDPOINTS.address.create, body);
    return {
      id: Number(res.address_id ?? res.data?.id ?? 0),
      message: res.message,
    };
  },

  update: async (id: number, body: AddressPayload): Promise<SavedAddress> => {
    const res = await api.post<SaveAddressResponse>(`${ENDPOINTS.address.update}${id}`, body);
    return { id, message: res.message };
  },

  remove: (id: number) => api.delete(`${ENDPOINTS.address.remove}${id}`),

  /** Angular sent availability[0].address_id (and crashed without it); this is the same id. */
  makeDefault: (id: number) => api.post(ENDPOINTS.address.makeDefault, { address_id: id }),

  countries: async (): Promise<Country[]> => {
    const res = await api.get<RecordsResponse<Country[]>>(ENDPOINTS.address.countries, { type: 'default' });
    return res.records ?? [];
  },

  states: async (countryId: string | number): Promise<State[]> => {
    const res = await api.get<RecordsResponse<State[]>>(ENDPOINTS.address.states, { country_id: countryId });
    return res.records ?? [];
  },
};
