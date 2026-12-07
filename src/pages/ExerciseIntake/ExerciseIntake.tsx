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
import CatalogToolbar, { CatalogMetaPill } from "@core/templates/CatalogToolbar";
import Tooltip from "@core/basic-components/Tooltip";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import useListQueryParams from "hooks/useListQueryParams";
import ToasterService from "utils/toaster.util";
import {
  useCreateExerciseIntakeMutation,
  useGetAllExerciseIntakeQuery,
  useRemoveExerciseIntakeMutation,
  useUpdateExerciseIntakeMutation,
  type ExerciseIntakeRow,
} from "redux/api/exerciseIntake/exerciseIntakeApi";
import { useGetHealthPreferenceOptionsQuery } from "redux/api/healthPreference/healthPreferenceApi";

const CALORIE_UNITS = ["kcal"] as const;
const TIME_UNITS = ["min", "hr"] as const;

const emptyForm = {
  name: "",
  description: "",
  calories: "",
  caloriesUnit: "kcal" as (typeof CALORIE_UNITS)[number],
  time: "",
  timeUnit: "min" as (typeof TIME_UNITS)[number],
  activityLevel: "",
};

export default function ExerciseIntake() {
  const listQuery = useListQueryParams();
  const { data, isLoading, isFetching } = useGetAllExerciseIntakeQuery({
    page: listQuery.page,
    page_size: listQuery.limit,
    ...(listQuery.debouncedSearch ? { name: listQuery.debouncedSearch } : {}),
  });
  const [createExercise] = useCreateExerciseIntakeMutation();
  const [updateExercise] = useUpdateExerciseIntakeMutation();
  const [removeExercise] = useRemoveExerciseIntakeMutation();
  const { data: levelData } = useGetHealthPreferenceOptionsQuery({
    type: "exercise_level",
    status: "active",
  });
  const levels = levelData?.healthPreferences || [];
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const exercises = data?.exercises || [];
  const count = data?.count ?? 0;

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const startEdit = (row: ExerciseIntakeRow) => {
    setEditingId(row._id);
    setForm({
      name: row.name || "",
      description: row.description || "",
      calories: String(row.calories ?? ""),
      caloriesUnit: row.caloriesUnit || "kcal",
      time: String(row.time ?? ""),
      timeUnit: row.timeUnit || "min",
      activityLevel: row.activityLevel || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async () => {
    const name = form.name.trim();
    const description = form.description.trim();
    const calories = Number(form.calories);
    const time = Number(form.time);
    if (!name) {
      ToasterService.showError("Name is required");
      return;
    }
    if (!description) {
      ToasterService.showError("Description is required");
      return;
    }
    if (!Number.isFinite(calories) || calories < 0) {
      ToasterService.showError("Calories burned must be 0 or more");
      return;
    }
    if (!Number.isFinite(time) || time <= 0) {
      ToasterService.showError("Time must be more than 0");
      return;
    }
    if (!form.activityLevel) {
      ToasterService.showError("Select an activity level");
      return;
    }
    const payload = {
      name,
      description,
      calories,
      caloriesUnit: form.caloriesUnit,
      time,
      timeUnit: form.timeUnit,
      activityLevel: form.activityLevel,
    };
    setSaving(true);
    try {
      if (editingId) {
        await updateExercise({ id: editingId, data: payload }).unwrap();
        ToasterService.showSuccess("Exercise updated");
      } else {
        await createExercise(payload).unwrap();
        ToasterService.showSuccess("Exercise added");
      }
      resetForm();
    } catch (error: any) {
      ToasterService.showError(
        error?.response?.data?.message ||
          error?.data?.message ||
          (editingId ? "Could not update exercise" : "Could not add exercise"),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      kicker="Exercise"
      title="Exercise"
      subtitle="Each exercise has its own calories, the time those calories are based on, and an activity level from health preferences."
      actions={
        <div style={{ display: "flex", gap: 8 }}>
          {editingId ? (
            <Button variant="outlined" disabled={saving} onClick={resetForm}>
              Cancel
            </Button>
          ) : null}
          <Button variant="contained" disabled={saving} onClick={() => void save()}>
            {saving ? "Saving…" : editingId ? "Update exercise" : "Add exercise"}
          </Button>
        </div>
      }
    >
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 20,
        }}
      >
        <TextField
          label="Exercise name"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Brisk walk"
        />
        <TextField
          label="Calories burned"
          type="number"
          value={form.calories}
          onChange={(e) => setForm((f) => ({ ...f, calories: e.target.value }))}
          inputProps={{ min: 0, step: "any" }}
        />
        <TextField
          select
          label="Calories unit"
          value={form.caloriesUnit}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              caloriesUnit: e.target.value as (typeof CALORIE_UNITS)[number],
            }))
          }
        >
          {CALORIE_UNITS.map((unit) => (
            <MenuItem key={unit} value={unit}>
              {unit}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Time"
          type="number"
          value={form.time}
          onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
          helperText="How long those calories cover"
          inputProps={{ min: 0, step: "any" }}
        />
        <TextField
          select
          label="Time unit"
          value={form.timeUnit}
          onChange={(e) =>
            setForm((f) => ({
              ...f,
              timeUnit: e.target.value as (typeof TIME_UNITS)[number],
            }))
          }
        >
          {TIME_UNITS.map((unit) => (
            <MenuItem key={unit} value={unit}>
              {unit}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Activity level"
          value={form.activityLevel}
          onChange={(e) => setForm((f) => ({ ...f, activityLevel: e.target.value }))}
          helperText={
            levels.length === 0
              ? "Add activity levels under Health preferences first."
              : "Saved as a reference to the health preference."
          }
        >
          {levels.map((level: { value: string; label: string }) => (
            <MenuItem key={level.value} value={level.value}>
              {level.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Description"
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder="Easy outdoor walk"
          multiline
          minRows={2}
          style={{ gridColumn: "1 / -1" }}
        />
      </section>

      <CatalogToolbar
        hint="Search by name. Edit a row to change its times or calories."
        search={listQuery.searchInput}
        onSearchChange={listQuery.setSearch}
        searchPlaceholder="Search exercises… (⌘K)"
        searchAriaLabel="Search exercises"
        meta={
          <>
            <CatalogMetaPill>{count} total</CatalogMetaPill>
            <CatalogMetaPill>{exercises.length} showing</CatalogMetaPill>
          </>
        }
      />

      <TableWrapper refreshing={isFetching && exercises.length > 0}>
        <TableContainer>
          <Table aria-label="Exercises" sx={adminTableSx}>
            <TableLoadingWrapper
              coloumns={6}
              loading={isLoading}
              length={exercises.length}
              message={
                listQuery.debouncedSearch
                  ? "No exercises match your search."
                  : "No exercises yet. Add the first one."
              }
            >
              <TableHead>
                <TableRow>
                  <StyledTableCell>Name</StyledTableCell>
                  <StyledTableCell>Description</StyledTableCell>
                  <StyledTableCell>Calories</StyledTableCell>
                  <StyledTableCell>Time</StyledTableCell>
                  <StyledTableCell>Activity level</StyledTableCell>
                  <StyledTableCellAction>Action</StyledTableCellAction>
                </TableRow>
              </TableHead>
              <TableBody>
                {exercises.map((row) => (
                  <StyledTableRow key={row._id}>
                    <StyledTableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.name}
                      </Typography>
                    </StyledTableCell>
                    <StyledTableCell>{row.description}</StyledTableCell>
                    <StyledTableCell>
                      {row.calories} {row.caloriesUnit || "kcal"}
                    </StyledTableCell>
                    <StyledTableCell>
                      {row.time} {row.timeUnit || "min"}
                    </StyledTableCell>
                    <StyledTableCell>{row.activityLevelName || "—"}</StyledTableCell>
                    <StyledTableCellAction>
                      <Tooltip title="Edit">
                        <IconButton onClick={() => startEdit(row)}>
                          <EditNoteIcon />
                        </IconButton>
                      </Tooltip>
                      <ConfirmDeleteButton
                        title="Remove exercise"
                        message={`Remove “${row.name}”?`}
                        onConfirm={async () => {
                          try {
                            await removeExercise(row._id).unwrap();
                            ToasterService.showSuccess("Exercise removed");
                          } catch (error: any) {
                            ToasterService.showError(
                              error?.response?.data?.message ||
                                error?.data?.message ||
                                "Could not remove exercise",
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
              {count} {count === 1 ? "exercise" : "exercises"}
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
