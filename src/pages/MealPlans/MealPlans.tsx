import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Skeleton, TextField } from "@mui/material";
import PageShell from "@core/templates/PageShell";
import StatusChip from "@core/templates/PageShell/StatusChip";
import mealPlanService from "services/mealPlan.service";
import ToasterService from "utils/toaster.util";
import RowActions from "@core/api-components/RowActions";
import Can from "@core/api-components/Can";
import "./MealPlans.css";

type Recipe = { id: string; name: string; imageUrl: string; calories?: number };
type Section = {
  title: string;
  imageUrl?: string;
  description?: string;
  recipes?: Recipe[];
};
type Plan = {
  id: string;
  title: string;
  heading?: string;
  status: string;
  sections?: Section[];
};

const ORDER = ["breakfast", "lunch", "dinner", "snacks"];

function rank(title: string) {
  const key = title.toLowerCase();
  const index = ORDER.findIndex((item) => key.includes(item));
  return index === -1 ? ORDER.length : index;
}

export default function MealPlans() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<Plan[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const [success, error]: any = await mealPlanService.getAll({});
    setLoading(false);
    if (error) {
      ToasterService.showError(
        error?.response?.data?.message || "Failed to load meal plans"
      );
      return;
    }
    const plans = (success?.data?.data?.plans || []).map((plan: any) => ({
      ...plan,
      id: String(plan.id || plan._id),
    }));
    setItems(plans);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matched = query
      ? items.filter((plan) => {
          const heading = (plan.heading || plan.title).toLowerCase();
          const inside = (plan.sections || []).some(
            (section) =>
              section.title.toLowerCase().includes(query) ||
              (section.recipes || []).some((recipe) =>
                recipe.name.toLowerCase().includes(query)
              )
          );
          return heading.includes(query) || inside;
        })
      : items;
    return [...matched].sort(
      (a, b) => rank(a.heading || a.title) - rank(b.heading || b.title)
    );
  }, [items, search]);

  return (
    <PageShell
      kicker="Meal Plans"
      title="Meal Plans"
      subtitle="Breakfast, Lunch, Dinner, and Snacks. Each section has four subheadings, a photo, and the recipes inside it."
      actions={
        <Can module="meal_plans" action="create">
        <Button variant="contained" onClick={() => navigate("/meal-plans/new")}>
          New plan
        </Button>
        </Can>
      }
    >
      <TextField
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search sections, subheadings, or recipes"
        size="small"
        fullWidth
        sx={{ mb: 2, maxWidth: 420 }}
      />
      {loading ? (
        <Skeleton variant="rounded" height={420} />
      ) : visible.length === 0 ? (
        <p>No meal plans yet — create the first plan.</p>
      ) : (
        <div className="meal-board">
          {visible.map((plan) => (
            <section className="meal-board__section" key={plan.id}>
              <div className="meal-board__head">
                <div>
                  <h2>{plan.heading || plan.title}</h2>
                  <StatusChip
                    label={plan.status}
                    tone={
                      plan.status === "published"
                        ? "ok"
                        : plan.status === "draft"
                          ? "warn"
                          : "info"
                    }
                  />
                </div>
                <RowActions
                  onEdit={() => navigate(`/meal-plans/${plan.id}`)}
                  deleteTitle="Delete meal plan"
                  deleteMessage={`Delete “${plan.title}”? Published mobile plans will disappear.`}
                  onDelete={async () => {
                    const [, error]: any = await mealPlanService.remove(plan.id);
                    if (error) {
                      ToasterService.showError(
                        error?.response?.data?.message || "Delete failed"
                      );
                      return;
                    }
                    ToasterService.showSuccess("Meal plan deleted");
                    await load();
                  }}
                />
              </div>
              <div className="meal-board__subs">
                {(plan.sections || []).map((section) => (
                  <article className="meal-sub" key={section.title}>
                    {section.imageUrl ? (
                      <img src={section.imageUrl} alt="" />
                    ) : (
                      <div className="meal-sub__empty">No image</div>
                    )}
                    <h3>{section.title}</h3>
                    {section.description ? <p>{section.description}</p> : null}
                    <div className="meal-recipes">
                      {(section.recipes || []).map((recipe) => (
                        <div className="meal-recipe" key={recipe.id}>
                          {recipe.imageUrl ? <img src={recipe.imageUrl} alt="" /> : null}
                          <span>
                            {recipe.name}
                            {recipe.calories ? ` · ${recipe.calories} kcal` : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </PageShell>
  );
}
