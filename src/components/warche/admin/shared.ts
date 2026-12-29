import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";

import type { getAdmin } from "@/lib/api/admin";
import { errorMessage } from "@/lib/store";

export type AdminData = NonNullable<Awaited<ReturnType<typeof getAdmin>>>;

export const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;
export const toCents = (value: unknown) => Math.round(Number(value) * 100);

/** Runs an admin write, reports the real outcome and reloads the data. */
export function useAction() {
  const router = useRouter();
  return async (work: () => Promise<unknown>, success = "Saved") => {
    try {
      await work();
      toast.success(success);
      await router.invalidate();
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };
}
