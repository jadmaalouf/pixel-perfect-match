import { useQuery } from "@tanstack/react-query";

import { api, ApiError } from "@/lib/api";
import { addDays, todayISO } from "@/lib/date";
import type { PlannedMeal } from "@/lib/types";

/**
 * Planned meals are addressed by id only, so we look one up inside a wide
 * window of the plan. Anything not found in that window is treated as gone.
 */
export function usePlannedMeal(id: string, enabled: boolean) {
  const today = todayISO();
  const query = useQuery({
    queryKey: ["plan-meal", id],
    queryFn: async (): Promise<PlannedMeal> => {
      const { meals } = await api.plan(addDays(today, -365), addDays(today, 365));
      const meal = meals.find((item) => item.id === id);
      if (!meal) throw new ApiError("This planned meal is no longer in your plan.", 404);
      return meal;
    },
    enabled,
    retry: false,
  });

  const notFound = query.error instanceof ApiError && query.error.status === 404;

  return {
    meal: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error,
    notFound,
    refetch: query.refetch,
  };
}
