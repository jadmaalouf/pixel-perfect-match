import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { MediaView, Profile, RoomState } from "./shared";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T = { ok: boolean }>(url: string, body?: unknown): Promise<T> {
  const init: RequestInit =
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "x-pr": "1", "content-type": "application/json" },
          body: JSON.stringify(body),
        };
  const response = await fetch(`/api/${url}`, init).catch(() => {
    throw new ApiError(0, "No connection. Check your network and try again.");
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data.error ?? "Request failed.");
  return data as T;
}

/** Runs a user action, showing failures as a message instead of losing them. */
export async function act(task: () => Promise<unknown>, success?: string) {
  try {
    await task();
    if (success) toast.success(success);
    return true;
  } catch (error) {
    toast.error(error instanceof Error ? error.message : "Something went wrong.");
    return false;
  }
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => api<{ user: Profile | null; retentionHours: number }>("me"),
  });
}

/** Live room state. Polling doubles as presence and reconnects by itself. */
export function useRoom(code: string) {
  const client = useQueryClient();
  const offset = useRef(0);
  const query = useQuery({
    queryKey: ["room", code],
    queryFn: async () => {
      const state = await api<RoomState>(`rooms/${code}/state`);
      offset.current = state.serverNow - Date.now();
      return state;
    },
    refetchInterval: (q) => {
      const error = q.state.error;
      return error instanceof ApiError && [401, 403, 404, 410].includes(error.status) ? false : 800;
    },
    refetchIntervalInBackground: true,
    retry: false,
  });
  return {
    ...query,
    offset,
    refresh: () => client.invalidateQueries({ queryKey: ["room", code] }),
  };
}

export function useMyMedia(code: string) {
  return useQuery({
    queryKey: ["media", code],
    queryFn: async () => (await api<{ media: MediaView[] }>(`rooms/${code}/media`)).media,
  });
}

/** Re-renders a few times a second for countdowns. */
export function useNow(interval = 100) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
}
