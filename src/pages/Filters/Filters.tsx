import { useMemo, useState } from "react";
import { Button, MenuItem, TextField } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PageShell from "@core/templates/PageShell";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import StoreImageField from "pages/Store/StoreImageField";
import ToasterService from "utils/toaster.util";
import Can from "@core/api-components/Can";
import {
  useCreateRecipeFilterMutation,
  useGetRecipeFiltersQuery,
  useRemoveRecipeFilterMutation,
  useUpdateRecipeFilterMutation,
  type RecipeFilterRow,
} from "redux/api/recipeFilter/recipeFilterApi";
import {
  useCreateHealthPreferenceMutation,
  useGetAllHealthPreferencesQuery,
  useRemoveHealthPreferenceMutation,
  useUpdateHealthPreferenceMutation,
} from "redux/api/healthPreference/healthPreferenceApi";
import "./Filters.css";

const SECTIONS = [
  { id: "calories", label: "Calories" },
  { id: "meal", label: "Meal" },
  { id: "cookTime", label: "Cooking time" },
  { id: "difficulty", label: "Difficulty" },
  { id: "diet", label: "Diet type" },
  { id: "ingredient", label: "Ingredients" },
  { id: "method", label: "Cooking method" },
];

const empty = {
  name: "",
  key: "",
  sortOrder: 0,
  status: "active",
  imageUrl: "",
  description: "",
};

function dietLines(item: any) {
  const lines = [item.key, item.status].filter(Boolean);
  if (item.description) lines.push(item.description);
  const english = item.en?.name;
  const arabic = item.ar?.name;
  if (english && english !== item.name) lines.push(`English: ${english}`);
  if (arabic && arabic !== item.name) lines.push(`Arabic: ${arabic}`);
  return lines.join(" · ");
}

export default function Filters() {
  const { data, isLoading, refetch } = useGetRecipeFiltersQuery();
  const [createFilter] = useCreateRecipeFilterMutation();
  const [updateFilter] = useUpdateRecipeFilterMutation();
  const [removeFilter] = useRemoveRecipeFilterMutation();
  const [createDiet] = useCreateHealthPreferenceMutation();
  const [updateDiet] = useUpdateHealthPreferenceMutation();
  const [removeDiet] = useRemoveHealthPreferenceMutation();
  const [section, setSection] = useState("ingredient");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const isDiet = section === "diet";
  const dietsQuery = useGetAllHealthPreferencesQuery(
    { type: "diet", page: 1, page_size: 100 },
    { skip: !isDiet }
  );

  const rows = useMemo(
    () => (data?.filters || []).filter((row) => row.section === section),
    [data, section]
  );

  const reset = () => {
    setEditingId(null);
    setForm(empty);
  };

  const startEdit = (row: RecipeFilterRow) => {
    setEditingId(row._id);
    setSection(row.section);
    setForm({
      name: row.name,
      key: row.key,
      sortOrder: row.sortOrder || 0,
      status: row.status || "active",
      imageUrl: row.imageUrl || "",
      description: "",
    });
  };

  const startDietEdit = (item: any) => {
    setEditingId(String(item._id));
    setForm({
      name: item.name || "",
      key: item.key || "",
      sortOrder: 0,
      status: item.status || "active",
      imageUrl: item.imageUrl || "",
      description: item.description || "",
    });
  };

  const save = async () => {
    if (!form.name.trim()) {
      ToasterService.showError("Name is required");
      return;
    }
    setSaving(true);
    const payload = {
      section,
      name: form.name.trim(),
      key: form.key.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      status: form.status,
      imageUrl: form.imageUrl,
    };
    const dietPayload = {
      type: "diet",
      name: form.name.trim(),
      description: form.description.trim(),
      status: form.status,
      imageUrl: form.imageUrl,
    };
    try {
      if (isDiet) {
        if (editingId) {
          await updateDiet({ id: editingId, data: dietPayload }).unwrap();
          ToasterService.showSuccess("Diet updated");
        } else {
          await createDiet(dietPayload).unwrap();
          ToasterService.showSuccess("Diet added");
        }
        void dietsQuery.refetch();
      } else if (editingId) {
        await updateFilter({ id: editingId, data: payload }).unwrap();
        ToasterService.showSuccess("Filter updated");
      } else {
        await createFilter(payload).unwrap();
        ToasterService.showSuccess("Filter added");
      }
      reset();
      if (!isDiet) void refetch();
    } catch (error: any) {
      ToasterService.showError(error?.data?.message || error?.response?.data?.message || "Could not save filter");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      kicker="Recipes"
      title="Filters"
      subtitle="Calories, meals, cooking time, difficulty, diet type, ingredients, and cooking methods. Each row shows its image and the other saved fields."
      actions={
        <div style={{ display: "flex", gap: 8 }}>
          {editingId ? (
            <Button variant="outlined" onClick={reset} disabled={saving}>
              Cancel
            </Button>
          ) : null}
          <Can module="recipes" action={editingId ? "edit" : "create"}>
          <Button variant="contained" onClick={() => void save()} disabled={saving}>
            {saving ? "Saving…" : editingId ? "Update" : isDiet ? "Add diet" : "Add filter"}
          </Button>
          </Can>
        </div>
      }
    >
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {SECTIONS.map((item) => (
          <Button
            key={item.id}
            size="small"
            variant={section === item.id ? "contained" : "outlined"}
            onClick={() => {
              setSection(item.id);
              reset();
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <div className="filters-form">
        <TextField
          label="Name"
          value={form.name}
          onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
          fullWidth
        />
        {isDiet ? (
          <TextField
            label="Description"
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            fullWidth
          />
        ) : (
          <TextField
            label="Key"
            value={form.key}
            onChange={(event) => setForm((current) => ({ ...current, key: event.target.value }))}
            helperText="Leave blank to build it from the name"
            fullWidth
          />
        )}
        {isDiet ? null : (
        <TextField
          label="Order"
          type="number"
          value={form.sortOrder}
          onChange={(event) => setForm((current) => ({ ...current, sortOrder: Number(event.target.value) }))}
          fullWidth
        />
        )}
        <TextField
          select
          label="Status"
          value={form.status}
          onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
          fullWidth
        >
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="inactive">Inactive</MenuItem>
        </TextField>
      </div>
      <div style={{ marginTop: 12, maxWidth: 360 }}>
        <StoreImageField
          label="Image"
          value={form.imageUrl}
          onChange={(url) => setForm((current) => ({ ...current, imageUrl: url }))}
          folder="catalog/images"
          helperText="Shown on the filter chip in the app"
        />
      </div>

      <div className="filters-list">
        {isDiet ? (
          <>
            {(dietsQuery.isLoading || dietsQuery.isFetching) && (dietsQuery.data?.healthPreference || []).length === 0 ? (
              <p>Loading diets…</p>
            ) : null}
            {!dietsQuery.isLoading && (dietsQuery.data?.healthPreference || []).length === 0 ? (
              <p>No diet types yet.</p>
            ) : null}
            {(dietsQuery.data?.healthPreference || []).map((item: any) => (
              <div className="filters-row" key={item._id}>
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt="" />
                ) : (
                  <div className="filters-thumb">No image</div>
                )}
                <div style={{ flex: 1 }}>
                  <strong>{item.name}</strong>
                  <span>{dietLines(item)}</span>
                </div>
                <Can module="recipes" action="edit">
                <Button size="small" startIcon={<EditOutlinedIcon />} onClick={() => startDietEdit(item)}>
                  Edit
                </Button>
                </Can>
                <ConfirmDeleteButton
                  title="Delete diet"
                  message={`Delete ${item.name}? It will leave the diet list and the app filters.`}
                  onConfirm={async () => {
                    await removeDiet(item._id).unwrap();
                    if (editingId === item._id) reset();
                    ToasterService.showSuccess("Diet deleted");
                    void dietsQuery.refetch();
                  }}
                />
              </div>
            ))}
          </>
        ) : null}
        {!isDiet && isLoading && rows.length === 0 ? <p>Loading filters…</p> : null}
        {!isDiet && !isLoading && rows.length === 0 ? <p>No filters in this section yet.</p> : null}
        {!isDiet && rows.map((row) => (
          <div className="filters-row" key={row._id}>
            {row.imageUrl ? (
              <img src={row.imageUrl} alt="" />
            ) : (
              <div className="filters-thumb">No image</div>
            )}
            <div style={{ flex: 1 }}>
              <strong>{row.name}</strong>
              <span>
                {row.key} · {row.status}
              </span>
            </div>
            <Can module="recipes" action="edit">
            <Button size="small" startIcon={<EditOutlinedIcon />} onClick={() => startEdit(row)}>
              Edit
            </Button>
            </Can>
            <ConfirmDeleteButton
              title="Delete filter"
              message={`Delete ${row.name}? The app will stop showing it.`}
              onConfirm={async () => {
                await removeFilter(row._id).unwrap();
                if (editingId === row._id) reset();
                ToasterService.showSuccess("Filter deleted");
                void refetch();
              }}
            />
          </div>
        ))}
      </div>
    </PageShell>
  );
}
