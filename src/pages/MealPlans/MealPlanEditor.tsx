import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, MenuItem, Skeleton, TextField } from "@mui/material";
import PageShell from "@core/templates/PageShell";
import StoreImageField from "pages/Store/StoreImageField";
import mealPlanService from "services/mealPlan.service";
import ToasterService from "utils/toaster.util";
import "./MealPlans.css";

type RecipeChip = { id: string; name: string; imageUrl: string };
type Section = {
  title: string;
  imageUrl: string;
  description: string;
  recipeIds: string[];
  recipes: RecipeChip[];
};

const blankSection = (): Section => ({
  title: "",
  imageUrl: "",
  description: "",
  recipeIds: [],
  recipes: [],
});

export default function MealPlanEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "new";

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [heading, setHeading] = useState("");
  const [status, setStatus] = useState("published");
  const [sections, setSections] = useState<Section[]>([blankSection()]);

  const loadPlan = useCallback(async () => {
    if (isNew || !id) return;
    setLoading(true);
    const [success, error]: any = await mealPlanService.getOne(id);
    setLoading(false);
    if (error) {
      ToasterService.showError(error?.response?.data?.message || "Failed to load meal plan");
      navigate("/meal-plans");
      return;
    }
    const plan = success?.data?.data?.plan;
    if (!plan) {
      navigate("/meal-plans");
      return;
    }
    setHeading(plan.heading || plan.title || "");
    setStatus(plan.status || "published");
    const rows = Array.isArray(plan.sections) ? plan.sections : [];
    setSections(
      rows.length
        ? rows.map((row: any) => ({
            title: row.title || "",
            imageUrl: row.imageUrl || "",
            description: row.description || "",
            recipeIds: (row.recipeIds || []).map((id: any) => String(id?.id || id?._id || id)),
            recipes: (row.recipes || []).map((recipe: any) => ({
              id: String(recipe.id || recipe._id),
              name: recipe.name || "",
              imageUrl: recipe.imageUrl || recipe.image || "",
            })),
          }))
        : [blankSection()]
    );
  }, [id, isNew, navigate]);

  useEffect(() => {
    void loadPlan();
  }, [loadPlan]);

  const patchSection = (index: number, patch: Partial<Section>) => {
    setSections((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const save = async () => {
    const title = heading.trim();
    if (!title) {
      ToasterService.showError("Heading is required");
      return;
    }
    const kept = sections
      .map((row) => ({
        title: row.title.trim(),
        imageUrl: row.imageUrl.trim(),
        description: row.description.trim(),
        recipeIds: row.recipeIds,
      }))
      .filter((row) => row.title);
    if (!kept.length) {
      ToasterService.showError("Add at least one subheading");
      return;
    }
    const payload = { title, heading: title, status, sections: kept };
    setSaving(true);
    const [success, error]: any = isNew
      ? await mealPlanService.create(payload)
      : await mealPlanService.update(String(id), payload);
    setSaving(false);
    if (error) {
      ToasterService.showError(error?.response?.data?.message || "Could not save meal plan");
      return;
    }
    ToasterService.showSuccess(success?.data?.message || (isNew ? "Meal plan created" : "Meal plan saved"));
    navigate("/meal-plans");
  };

  if (loading) {
    return (
      <PageShell title="Meal plan" subtitle="Loading…">
        <Skeleton variant="rounded" height={360} />
      </PageShell>
    );
  }

  return (
    <PageShell
      kicker="Meal Plans"
      title={isNew ? "New meal plan" : heading || "Edit meal plan"}
      subtitle="Breakfast, Lunch, Dinner, or Snacks. Each subheading has a photo and the recipes listed under it."
      actions={
        <>
          <Button variant="outlined" onClick={() => navigate("/meal-plans")}>
            Cancel
          </Button>
          <Button variant="contained" onClick={() => void save()} disabled={!heading.trim() || saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <div className="meal-plan-editor">
        <div className="meal-plan-editor__fields">
          <TextField
            label="Heading"
            value={heading}
            onChange={(event) => setHeading(event.target.value)}
            fullWidth
            required
            placeholder="Breakfast"
          />
          <TextField select label="Status" value={status} onChange={(event) => setStatus(event.target.value)} fullWidth>
            <MenuItem value="published">Published</MenuItem>
            <MenuItem value="draft">Draft</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
        </div>

        <section className="meal-plan-sections">
          <div className="meal-plan-sections__head">
            <div>
              <h2>Subheadings</h2>
              <p>Four groups under this section, each with a photo and its recipes.</p>
            </div>
            <Button variant="outlined" onClick={() => setSections((current) => [...current, blankSection()])}>
              Add subheading
            </Button>
          </div>
          {sections.map((section, index) => (
            <article className="meal-plan-section" key={index}>
              <TextField
                label="Subheading"
                value={section.title}
                onChange={(event) => patchSection(index, { title: event.target.value })}
                fullWidth
                placeholder="Easy breakfast"
              />
              <StoreImageField
                label="Image"
                value={section.imageUrl}
                onChange={(url) => patchSection(index, { imageUrl: url })}
                folder="catalog/images"
                helperText="Shown with this subheading in the app."
              />
              <TextField
                label="Description"
                value={section.description}
                onChange={(event) => patchSection(index, { description: event.target.value })}
                fullWidth
                multiline
                minRows={2}
              />
              {section.recipes.length > 0 ? (
                <div className="meal-recipes">
                  {section.recipes.map((recipe) => (
                    <div className="meal-recipe" key={recipe.id}>
                      {recipe.imageUrl ? <img src={recipe.imageUrl} alt="" /> : null}
                      <span>{recipe.name}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              <Button
                color="inherit"
                disabled={sections.length === 1}
                onClick={() => setSections((current) => current.filter((_, i) => i !== index))}
              >
                Remove subheading
              </Button>
            </article>
          ))}
        </section>
      </div>
    </PageShell>
  );
}
