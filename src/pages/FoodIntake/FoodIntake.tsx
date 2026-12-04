import { useState } from "react";
import {
  Button,
  IconButton,
  MenuItem,
  Pagination,
  Table,
  TableBody,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import EditNoteIcon from "@mui/icons-material/EditNote";
import PageShell from "@core/templates/PageShell";
import TableWrapper from "@core/templates/TableWrapper";
import TableLoadingWrapper from "@core/templates/TableLoadingWrapper";
import {
  StyledTableCell,
  StyledTableCellAction,
  StyledTableRow,
  adminTableSx,
} from "@core/templates/Tables";
import CatalogToolbar, {
  CatalogMetaPill,
} from "@core/templates/CatalogToolbar";
import Tooltip from "@core/basic-components/Tooltip";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import useListQueryParams from "hooks/useListQueryParams";
import ToasterService from "utils/toaster.util";
import {
  useCreateFoodIntakeMutation,
  useGetAllFoodIntakeQuery,
  useRemoveFoodIntakeMutation,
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

const mealLabel = (value: string) =>
  MEALS.find((meal) => meal.value === value)?.label || value;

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

export default function FoodIntake() {
  const listQuery = useListQueryParams();
  const mealType =
    listQuery.status !== "all" ? listQuery.status : undefined;
  const { data, isLoading, isFetching } = useGetAllFoodIntakeQuery({
    page: listQuery.page,
    page_size: listQuery.limit,
    ...(listQuery.debouncedSearch ? { name: listQuery.debouncedSearch } : {}),
    ...(mealType ? { mealType } : {}),
  });
  const [createFood] = useCreateFoodIntakeMutation();
  const [updateFood] = useUpdateFoodIntakeMutation();
  const [removeFood] = useRemoveFoodIntakeMutation();
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const foods = data?.foods || [];
  const count = data?.count ?? 0;

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const startEdit = (row: FoodIntakeRow) => {
    setEditingId(row._id);
    setForm({
      name: row.name || "",
      calories: String(row.calories ?? ""),
      amount: row.amount == null ? "" : String(row.amount),
      unit: row.unit || "ml",
      mealType: row.mealType,
      nutrients: toLineForm(row.nutrients, "g"),
      vitamins: toLineForm(row.vitamins, "mg"),
      minerals: toLineForm(row.minerals, "mg"),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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
      if (editingId) {
        await updateFood({ id: editingId, data: payload }).unwrap();
        ToasterService.showSuccess("Food updated");
      } else {
        await createFood(payload).unwrap();
        ToasterService.showSuccess("Food added");
      }
      resetForm();
    } catch (error: any) {
      ToasterService.showError(
        error?.response?.data?.message ||
          error?.data?.message ||
          (editingId ? "Could not update food" : "Could not add food")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      kicker="Food Intake"
      title="Food"
      subtitle="Add a food with calories and a serving such as 100 ml, then nutrients, vitamins, and minerals."
      actions={
        <div style={{ display: "flex", gap: 8 }}>
          {editingId ? (
            <Button variant="outlined" disabled={saving} onClick={resetForm}>
              Cancel
            </Button>
          ) : null}
          <Button variant="contained" disabled={saving} onClick={() => void save()}>
            {saving ? "Saving…" : editingId ? "Update food" : "Add food"}
          </Button>
        </div>
      }
    >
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

      <CatalogToolbar
        hint="Search the list, or filter by meal. Edit a row to change it."
        search={listQuery.searchInput}
        onSearchChange={listQuery.setSearch}
        searchPlaceholder="Search foods… (⌘K)"
        searchAriaLabel="Search foods"
        meta={
          <>
            <CatalogMetaPill>{count} total</CatalogMetaPill>
            <CatalogMetaPill>{foods.length} showing</CatalogMetaPill>
          </>
        }
        chips={[
          { id: "all", label: "All" },
          ...MEALS.map((meal) => ({ id: meal.value, label: meal.label })),
        ]}
        activeChip={listQuery.status}
        onChipChange={(id) => listQuery.setStatus(id)}
      />

      <TableWrapper refreshing={isFetching && foods.length > 0}>
        <TableContainer>
          <Table aria-label="Food intake" sx={adminTableSx}>
            <TableLoadingWrapper
              coloumns={6}
              loading={isLoading}
              length={foods.length}
              message={
                listQuery.debouncedSearch || listQuery.status !== "all"
                  ? "No foods match your search or meal."
                  : "No foods yet. Add the first breakfast, lunch, dinner, or snack."
              }
            >
              <TableHead>
                <TableRow>
                  <StyledTableCell>Name</StyledTableCell>
                  <StyledTableCell>Calories</StyledTableCell>
                  <StyledTableCell>Serving</StyledTableCell>
                  <StyledTableCell>Sections</StyledTableCell>
                  <StyledTableCell>Type</StyledTableCell>
                  <StyledTableCellAction>Action</StyledTableCellAction>
                </TableRow>
              </TableHead>
              <TableBody>
                {foods.map((row) => (
                  <StyledTableRow key={row._id}>
                    <StyledTableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.name}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell>{row.calories} kcal</StyledTableCell>
                    <StyledTableCell>
                      {row.amount == null ? "—" : `${row.amount} ${row.unit}`}
                    </StyledTableCell>
                    <StyledTableCell>
                      {row.nutrients?.length || 0} nutrients · {row.vitamins?.length || 0} vitamins ·{" "}
                      {row.minerals?.length || 0} minerals
                    </StyledTableCell>
                    <StyledTableCell>{mealLabel(row.mealType)}</StyledTableCell>
                    <StyledTableCellAction>
                      <Tooltip title="Edit">
                        <IconButton onClick={() => startEdit(row)}>
                          <EditNoteIcon />
                        </IconButton>
                      </Tooltip>
                      <ConfirmDeleteButton
                        title="Remove food"
                        message={`Remove “${row.name}” from ${mealLabel(row.mealType)}?`}
                        onConfirm={async () => {
                          try {
                            await removeFood(row._id).unwrap();
                            ToasterService.showSuccess("Food removed");
                          } catch (error: any) {
                            ToasterService.showError(
                              error?.response?.data?.message ||
                                error?.data?.message ||
                                "Could not remove food"
                            );
                          }
                        }}
                      />
                    </StyledTableCellAction>
                  </StyledTableRow>
                ))}
              </TableBody>
            </TableLoadingWrapper>
          </Table>
        </TableContainer>
        {count > 0 ? (
          <div className="pagination-list-bottom">
            <p>
              {count} {count === 1 ? "food" : "foods"}
            </p>
            <Pagination
              variant="outlined"
              color="primary"
              page={listQuery.page}
              count={Math.max(1, Math.ceil(count / listQuery.limit))}
              onChange={(_e, page) => listQuery.setPage(page)}
            />
          </div>
        ) : null}
      </TableWrapper>
    </PageShell>
  );
}
