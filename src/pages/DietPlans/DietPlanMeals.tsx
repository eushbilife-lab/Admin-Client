import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Checkbox, FormControlLabel, MenuItem, Skeleton, TextField } from "@mui/material";
import StatusChip from "@core/templates/PageShell/StatusChip";
import dietPlanService from "services/dietPlan.service";
import ToasterService from "utils/toaster.util";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";

const MEALS = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
  { key: "snack", label: "Snack" },
] as const;

const INTERESTS = [
  { key: "vegetarian", label: "Vegetarian" },
  { key: "vegan", label: "Vegan" },
  { key: "keto", label: "Keto" },
  { key: "low_carb", label: "Low carb" },
  { key: "high_protein", label: "High protein" },
  { key: "low_sugar", label: "Low sugar" },
  { key: "gluten_free", label: "Gluten free" },
  { key: "dairy_free", label: "Dairy free" },
  { key: "mediterranean", label: "Mediterranean" },
  { key: "organic", label: "Organic" },
];

type MealRow = {
  _id?: string;
  id?: string;
  meal: string;
  name: string;
  interests?: string[];
  status?: string;
};

const emptyForm = {
  meal: "breakfast",
  name: "",
  interests: [] as string[],
  status: "published",
};

export default function DietPlanMeals() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [items, setItems] = useState<MealRow[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    const [success, error]: any = await dietPlanService.getMeals();
    setLoading(false);
    if (error) {
      ToasterService.showError(error?.response?.data?.message || "Failed to load meal names");
      return;
    }
    setItems(success?.data?.data?.meals || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(
    () => (filter === "all" ? items : items.filter((row) => row.meal === filter)),
    [filter, items]
  );

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const toggleInterest = (key: string) => {
    setForm((current) => ({
      ...current,
      interests: current.interests.includes(key)
        ? current.interests.filter((item) => item !== key)
        : [...current.interests, key],
    }));
  };

  const save = async () => {
    if (!form.name.trim()) {
      ToasterService.showError("Meal name is required");
      return;
    }
    setSaving(true);
    const payload = {
      meal: form.meal,
      name: form.name.trim(),
      interests: form.interests,
      status: form.status,
    };
    const [, error]: any = editingId
      ? await dietPlanService.updateMeal(editingId, payload)
      : await dietPlanService.createMeal(payload);
    setSaving(false);
    if (error) {
      ToasterService.showError(error?.response?.data?.message || "Could not save meal name");
      return;
    }
    ToasterService.showSuccess(editingId ? "Meal name updated" : "Meal name added");
    resetForm();
    await load();
  };

  const remove = async (row: MealRow) => {
    const id = row._id || row.id;
    if (!id) return;
    const [, error]: any = await dietPlanService.removeMeal(id);
    if (error) {
      ToasterService.showError(error?.response?.data?.message || "Delete failed");
      return;
    }
    ToasterService.showSuccess("Meal name deleted");
    if (editingId === id) resetForm();
    await load();
  };

  return (
    <div className="diet-tab">
      <p className="diet-tab__intro">
        Add breakfast, lunch, dinner, and snack names. The app shows the names that fit each
        member in Diet plans and builds that member plan from the diet and food interests saved
        on the profile. Tag vegetarian and vegan names. Leave interests empty only when the name
        suits every diet.
      </p>

      <section className="diet-plan-form store-order-card">
        <header className="store-order-card__head">
          <h3>{editingId ? "Edit meal name" : "Add meal name"}</h3>
          {editingId ? (
            <Button size="small" onClick={resetForm}>
              Cancel edit
            </Button>
          ) : null}
        </header>
        <div className="diet-plan-form__grid">
          <TextField
            select
            label="Meal"
            size="small"
            value={form.meal}
            onChange={(e) => setForm((current) => ({ ...current, meal: e.target.value }))}
          >
            {MEALS.map((meal) => (
              <MenuItem key={meal.key} value={meal.key}>
                {meal.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="Name"
            size="small"
            value={form.name}
            onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))}
            fullWidth
          />
          <TextField
            select
            label="Status"
            size="small"
            value={form.status}
            onChange={(e) => setForm((current) => ({ ...current, status: e.target.value }))}
          >
            <MenuItem value="published">published</MenuItem>
            <MenuItem value="draft">draft</MenuItem>
          </TextField>
        </div>
        <div className="diet-meal-interests">
          {INTERESTS.map((interest) => (
            <FormControlLabel
              key={interest.key}
              control={
                <Checkbox
                  size="small"
                  checked={form.interests.includes(interest.key)}
                  onChange={() => toggleInterest(interest.key)}
                />
              }
              label={interest.label}
            />
          ))}
        </div>
        <div className="diet-plan-form__actions">
          <Button variant="contained" onClick={() => void save()} disabled={saving}>
            {saving ? "Saving…" : editingId ? "Save changes" : "Add meal name"}
          </Button>
        </div>
      </section>

      <div className="diet-toolbar">
        <TextField
          select
          label="Show"
          size="small"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="all">All meals</MenuItem>
          {MEALS.map((meal) => (
            <MenuItem key={meal.key} value={meal.key}>
              {meal.label}
            </MenuItem>
          ))}
        </TextField>
      </div>

      {loading ? <Skeleton height={160} sx={{ borderRadius: 2 }} /> : null}
      {!loading && !visible.length ? <p className="diet-muted">No meal names yet.</p> : null}
      <div className="diet-plan-list">
        {visible.map((row) => (
          <article className="diet-meal-row" key={row._id || row.id}>
            <div>
              <div className="diet-plan-row__top">
                <strong>{row.name}</strong>
                <StatusChip status={row.status || "published"} />
              </div>
              <p>
                {MEALS.find((meal) => meal.key === row.meal)?.label || row.meal}
                {row.interests?.length ? ` · ${row.interests.join(", ")}` : " · Every profile"}
              </p>
            </div>
            <div className="diet-meal-row__actions">
              <Button
                size="small"
                onClick={() => {
                  setEditingId(row._id || row.id || null);
                  setForm({
                    meal: row.meal || "breakfast",
                    name: row.name || "",
                    interests: row.interests || [],
                    status: row.status || "published",
                  });
                }}
              >
                Edit
              </Button>
              <ConfirmDeleteButton onConfirm={() => void remove(row)} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
