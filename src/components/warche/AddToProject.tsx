import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { getMine, saveProjectItems } from "@/lib/api/shop";
import { errorMessage, useI18n, useStore } from "@/lib/store";

export function AddToProject({ productId, qty }: { productId: number; qty: number }) {
  const { t } = useI18n();
  const { user } = useStore();
  const mine = useQuery({
    queryKey: ["mine", user?.id],
    queryFn: () => getMine(),
    enabled: !!user,
  });

  if (!user || !mine.data?.projects.length) {
    return (
      <Link to="/projects" className="btn">
        {t("addToProject")}
      </Link>
    );
  }

  async function add(projectId: number) {
    const project = mine.data?.projects.find((p) => p.id === projectId);
    if (!project) return;
    const items = [...project.items.filter((i) => i.productId !== productId), { productId, qty }];
    try {
      await saveProjectItems({ data: { projectId, items } });
      await mine.refetch();
      toast.success(`${project.name} ✓`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <select
      className="input !w-auto"
      value=""
      aria-label={t("addToProject")}
      onChange={(e) => add(Number(e.target.value))}
    >
      <option value="" disabled>
        {t("addToProject")}
      </option>
      {mine.data.projects.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}
