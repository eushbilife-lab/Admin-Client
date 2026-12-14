import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, MenuItem, TextField, Typography } from "@mui/material";
import PageShell from "@core/templates/PageShell";
import CircleLoader from "@core/basic-components/CircleLoader";
import ToasterService from "utils/toaster.util";
import {
  useCreateFoodIntakeMutation,
  useGetFoodIntakeQuery,
  useUpdateFoodIntakeMutation,
  type FoodIntakeLine,
  type FoodIntakeRow,
} from "redux/api/foodIntake/foodIntakeApi";

const MEALS = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
] as const;

const UNITS = ["g", "mg", "mcg", "ml", "kcal", "IU", "%"] as const;

type LineForm = { name: string; amount: string; unit: string };
type LineKey = "nutrients" | "vitamins" | "minerals";

const blankLine = (unit = "mg"): LineForm => ({ name: "", amount: "", unit });

const emptyForm = {
  name: "",
  calories: "",
  amount: "",
  unit: "ml",
  mealType: "breakfast" as FoodIntakeRow["mealType"],
  nutrients: [] as LineForm[],
  vitamins: [] as LineForm[],
  minerals: [] as LineForm[],
};

const toLineForm = (rows?: FoodIntakeLine[], unit = "mg"): LineForm[] =>
  (rows || []).map((row) => ({
    name: row.name || "",
    amount: String(row.amount ?? ""),
    unit: row.unit || unit,
  }));

function LineSection({
  title,
  hint,
  rows,
  onAdd,
  onChange,
  onRemove,
}: {
  title: string;
  hint: string;
  rows: LineForm[];
  onAdd: () => void;
  onChange: (index: number, patch: Partial<LineForm>) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <section
      style={{
        border: "1px solid var(--border, #e6e6e6)",
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <div>
          <Typography fontWeight={700}>{title}</Typography>
          <Typography variant="body2" sx={{ color: "var(--text-secondary)" }}>
            {hint}
          </Typography>
        </div>
        <Button variant="outlined" onClick={onAdd}>
          Add more
        </Button>
      </div>
      {rows.length === 0 ? (
        <Typography variant="body2" sx={{ color: "var(--text-tertiary)" }}>
          None yet.
        </Typography>
      ) : (
        rows.map((row, index) => (
          <div
            key={`${title}-${index}`}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 12,
              marginBottom: 10,
            }}
          >
            <TextField
              label="Name"
              value={row.name}
              onChange={(e) => onChange(index, { name: e.target.value })}
            />
            <TextField
              label="Amount"
              type="number"
              value={row.amount}
              onChange={(e) => onChange(index, { amount: e.target.value })}
              inputProps={{ min: 0, step: "any" }}
            />
            <TextField
              select
              label="Unit"
              value={row.unit}
              onChange={(e) => onChange(index, { unit: e.target.value })}
            >
              {UNITS.map((unit) => (
                <MenuItem key={unit} value={unit}>
                  {unit}
                </MenuItem>
              ))}
            </TextField>
            <Button color="inherit" onClick={() => onRemove(index)}>
              Remove
            </Button>
          </div>
        ))
      )}
    </section>
  );
}

export default function FoodIntakeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "new";
  const { data, isLoading, isError } = useGetFoodIntakeQuery(id || "", {
    skip: isNew,
  });
  const [createFood] = useCreateFoodIntakeMutation();
  const [updateFood] = useUpdateFoodIntakeMutation();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (!data) return;
    setForm({
      name: data.name || "",
      calories: String(data.calories ?? ""),
      amount: data.amount == null ? "" : String(data.amount),
      unit: data.unit || "ml",
      mealType: data.mealType,
      nutrients: toLineForm(data.nutrients, "g"),
      vitamins: toLineForm(data.vitamins, "mg"),
      minerals: toLineForm(data.minerals, "mg"),
    });
  }, [data]);

  const setLine = (key: LineKey, index: number, patch: Partial<LineForm>) => {
    setForm((current) => ({
      ...current,
      [key]: current[key].map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }));
  };

  const packLines = (rows: LineForm[], label: string) => {
    const packed: FoodIntakeLine[] = [];
    for (let i = 0; i < rows.length; i += 1) {
      const name = rows[i].name.trim();
      const amountText = rows[i].amount.trim();
      if (!name && !amountText) continue;
      const amount = Number(amountText);
      if (!name) {
        ToasterService.showError(`${label} row ${i + 1} needs a name`);
        return null;
      }
      if (!Number.isFinite(amount) || amount < 0) {
        ToasterService.showError(`${label} row ${i + 1} needs an amount, such as 100`);
        return null;
      }
      packed.push({
        name,
        amount,
        unit: rows[i].unit as FoodIntakeLine["unit"],
      });
    }
    return packed;
  };

  const save = async () => {
    const name = form.name.trim();
    const calories = Number(form.calories);
    const amount = Number(form.amount);
    if (!name) {
      ToasterService.showError("Name is required");
      return;
    }
    if (!Number.isFinite(calories) || calories < 0) {
      ToasterService.showError("Calories must be 0 or more");
      return;
    }
    if (!Number.isFinite(amount) || amount < 0) {
      ToasterService.showError("Serving amount must be 0 or more, such as 100 ml");
      return;
    }
    const nutrients = packLines(form.nutrients, "Nutrients");
    const vitamins = packLines(form.vitamins, "Vitamins");
    const minerals = packLines(form.minerals, "Minerals");
    if (!nutrients || !vitamins || !minerals) return;
    const payload = {
      name,
      calories,
      amount,
      unit: form.unit,
      mealType: form.mealType,
      nutrients,
      vitamins,
      minerals,
    };
    setSaving(true);
    try {
      if (isNew) {
        await createFood(payload).unwrap();
        ToasterService.showSuccess("Food added");
      } else {
        await updateFood({ id: id!, data: payload }).unwrap();
        ToasterService.showSuccess("Food updated");
      }
      navigate("/food-intake");
    } catch (error: any) {
      ToasterService.showError(
        error?.response?.data?.message ||
          error?.data?.message ||
          (isNew ? "Could not add food" : "Could not update food")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      kicker="Food Intake"
      title={isNew ? "Add food" : data?.name || "Edit food"}
      subtitle="Name, calories, serving, meal, then nutrients, vitamins, and minerals."
      actions={
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="outlined" disabled={saving} onClick={() => navigate("/food-intake")}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={saving || (!isNew && isLoading)}
            onClick={() => void save()}
          >
            {saving ? "Saving…" : isNew ? "Add food" : "Update food"}
          </Button>
        </div>
      }
    >
      {(saving || (!isNew && isLoading)) && <CircleLoader />}
      {!isNew && isError ? (
        <Typography sx={{ color: "var(--text-secondary)" }}>
          This food is not on the list anymore.
        </Typography>
      ) : (
        <>
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Oatmeal"
            />
            <TextField
              label="Calories"
              type="number"
              value={form.calories}
              onChange={(e) => setForm((f) => ({ ...f, calories: e.target.value }))}
              helperText="kcal"
              inputProps={{ min: 0, step: "any" }}
            />
            <TextField
              label="Serving"
              type="number"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="100"
              inputProps={{ min: 0, step: "any" }}
            />
            <TextField
              select
              label="Serving unit"
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
            >
              {UNITS.map((unit) => (
                <MenuItem key={unit} value={unit}>
                  {unit}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Type"
              value={form.mealType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  mealType: e.target.value as FoodIntakeRow["mealType"],
                }))
              }
            >
              {MEALS.map((meal) => (
                <MenuItem key={meal.value} value={meal.value}>
                  {meal.label}
                </MenuItem>
              ))}
            </TextField>
          </section>

          <LineSection
            title="Nutrients"
            hint="Protein, carbs, fat, fiber. Example: 12 g."
            rows={form.nutrients}
            onAdd={() =>
              setForm((f) => ({ ...f, nutrients: [...f.nutrients, blankLine("g")] }))
            }
            onChange={(index, patch) => setLine("nutrients", index, patch)}
            onRemove={(index) =>
              setForm((f) => ({
                ...f,
                nutrients: f.nutrients.filter((_, i) => i !== index),
              }))
            }
          />
          <LineSection
            title="Vitamins"
            hint="Example: Vitamin C, 40 mg."
            rows={form.vitamins}
            onAdd={() =>
              setForm((f) => ({ ...f, vitamins: [...f.vitamins, blankLine("mg")] }))
            }
            onChange={(index, patch) => setLine("vitamins", index, patch)}
            onRemove={(index) =>
              setForm((f) => ({
                ...f,
                vitamins: f.vitamins.filter((_, i) => i !== index),
              }))
            }
          />
          <LineSection
            title="Minerals"
            hint="Example: Calcium, 100 mg."
            rows={form.minerals}
            onAdd={() =>
              setForm((f) => ({ ...f, minerals: [...f.minerals, blankLine("mg")] }))
            }
            onChange={(index, patch) => setLine("minerals", index, patch)}
            onRemove={(index) =>
              setForm((f) => ({
                ...f,
                minerals: f.minerals.filter((_, i) => i !== index),
              }))
            }
          />
        </>
      )}
    </PageShell>
  );
}
