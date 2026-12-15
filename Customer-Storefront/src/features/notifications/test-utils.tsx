import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/** A WebSocket stand-in the tests drive by hand. */
export class FakeSocket {
  static instances: FakeSocket[] = [];
  static latest() {
    return FakeSocket.instances[FakeSocket.instances.length - 1];
  }

  readyState = 0;
  sent: string[] = [];
  closedWith: number | undefined;
  onopen: ((event: unknown) => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;

  constructor(public url: string) {
    FakeSocket.instances.push(this);
  }

  send(data: string) {
    this.sent.push(data);
  }

  close(code?: number) {
    this.readyState = 3;
    this.closedWith = code;
  }

  /** Test helpers: the server side. */
  serverOpen() {
    this.readyState = 1;
    this.onopen?.({});
  }

  serverSend(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }

  serverDrop(code = 1006) {
    this.readyState = 3;
    this.onclose?.({ code });
  }

  sentMessages() {
    return this.sent.map((frame) => JSON.parse(frame) as Record<string, unknown>);
  }
}

export function makeQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
}

export function withQueryClient(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}
