import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { toast } from "sonner";

import { api, ApiError } from "./api";
import type { SessionPayload } from "./types";

interface SessionContextValue {
  session: SessionPayload | null;
  loading: boolean;
  refresh: () => Promise<unknown>;
  signOut: () => Promise<void>;
  /** Writes a fresh session into the cache so guards see it before navigating. */
  applySession: (payload: SessionPayload) => void;
}

const SessionContext = createContext<SessionContextValue>({
  session: null,
  loading: true,
  refresh: async () => undefined,
  signOut: async () => undefined,
  applySession: () => undefined,
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const query = useQuery({
    queryKey: ["session"],
    queryFn: api.session,
    staleTime: 15_000,
  });

  const session = useMemo<SessionPayload | null>(() => {
    const data = query.data;
    if (!data || !data.user || !data.profile || !data.restrictions) return null;
    return {
      user: data.user,
      profile: data.profile,
      restrictions: data.restrictions,
      isDemo: Boolean(data.isDemo),
    };
  }, [query.data]);

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries();
  }, [queryClient]);

  const applySession = useCallback(
    (payload: SessionPayload) => {
      queryClient.setQueryData(["session"], payload);
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    await api.logout();
    queryClient.clear();
    await queryClient.invalidateQueries();
    await navigate({ to: "/welcome" });
  }, [navigate, queryClient]);

  return (
    <SessionContext.Provider
      value={{ session, loading: query.isLoading, refresh, signOut, applySession }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}

/** Guard for app screens: redirects to the welcome screen when signed out. */
export function useRequireSession() {
  const { session, loading } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !session) {
      void navigate({ to: "/welcome" });
    }
  }, [loading, session, navigate]);

  return { session, loading, ready: Boolean(session) };
}

export function useAppMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: { successMessage?: string; invalidate?: string[]; onSuccess?: (data: TData) => void },
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (data) => {
      const keys = options?.invalidate ?? [];
      await Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
      if (options?.successMessage) toast.success(options.successMessage);
      options?.onSuccess?.(data);
    },
    onError: (error) => {
      const message =
        error instanceof ApiError ? error.message : "Something went wrong. Try again.";
      toast.error(message);
    },
  });
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Try again.";
}
