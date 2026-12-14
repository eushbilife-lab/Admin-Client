import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, MenuItem, TextField } from "@mui/material";
import PageShell from "@core/templates/PageShell";
import CircleLoader from "@core/basic-components/CircleLoader";
import ToasterService from "utils/toaster.util";
import { useGetHealthPreferenceOptionsQuery } from "redux/api/healthPreference/healthPreferenceApi";
import {
  useCreateExerciseIntakeMutation,
  useGetExerciseIntakeQuery,
  useUpdateExerciseIntakeMutation,
} from "redux/api/exerciseIntake/exerciseIntakeApi";
import "../Store/Store.css";

const empty = {
  name: "",
  description: "",
  calories: "",
  time: "",
  timeUnit: "min",
  audience: "both",
  equipment: "free",
  place: "home",
  activityLevel: "",
  forAllLevels: true,
};

export default function ExerciseIntakeForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id || id === "new";
  const { data, isLoading } = useGetExerciseIntakeQuery(id || "", { skip: isNew });
  const { data: levelData } = useGetHealthPreferenceOptionsQuery({
    type: "exercise_level",
    status: "active",
  });
  const levels = levelData?.healthPreferences || [];
  const [createExercise] = useCreateExerciseIntakeMutation();
  const [updateExercise] = useUpdateExerciseIntakeMutation();
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data || isNew) return;
    setForm({
      name: data.name || "",
      description: data.description || "",
      calories: String(data.calories ?? ""),
      time: String(data.time ?? ""),
      timeUnit: data.timeUnit || "min",
      audience: data.audience || "both",
      equipment: data.equipment || "free",
      place: data.place || "home",
      activityLevel: data.activityLevel || "",
      forAllLevels: data.forAllLevels !== false,
    });
  }, [data, isNew]);

  const set = (key: keyof typeof empty, value: string | boolean) =>
    setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    const name = form.name.trim();
    const description = form.description.trim();
    const calories = Number(form.calories);
    const time = Number(form.time);
    if (!name) return ToasterService.showError("Name is required");
    if (!description) return ToasterService.showError("Description is required");
    if (!Number.isFinite(calories) || calories < 0) {
      return ToasterService.showError("Calories burned must be 0 or more");
    }
    if (!Number.isFinite(time) || time <= 0) return ToasterService.showError("Time must be more than 0");
    if (!form.activityLevel) return ToasterService.showError("Select an activity level");
    const payload = {
      name,
      description,
      calories,
      caloriesUnit: "kcal",
      time,
      timeUnit: form.timeUnit,
      audience: form.audience,
      equipment: form.equipment,
      place: form.place,
      activityLevel: form.activityLevel,
      forAllLevels: form.forAllLevels,
    };
    setSaving(true);
    try {
      if (isNew) {
        await createExercise(payload).unwrap();
        ToasterService.showSuccess("Exercise added");
      } else {
        await updateExercise({ id: String(id), data: payload }).unwrap();
        ToasterService.showSuccess("Exercise updated");
      }
      navigate("/exercise-intake");
    } catch (error: any) {
      ToasterService.showError(
        error?.response?.data?.message || error?.data?.message || "Could not save exercise"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      kicker="Exercise"
      title={isNew ? "Add exercise" : "Edit exercise"}
      subtitle="Calories are for the time you enter. Choose who it is for, the equipment, and where it is done."
      actions={
        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="outlined" onClick={() => navigate("/exercise-intake")} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={() => void save()} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      }
    >
      {isLoading && !isNew ? <CircleLoader /> : null}
      <div className="store-editor">
        <TextField label="Name" value={form.name} onChange={(event) => set("name", event.target.value)} fullWidth />
        <TextField
          label="Description"
          value={form.description}
          onChange={(event) => set("description", event.target.value)}
          multiline
          minRows={3}
          fullWidth
          helperText="How to do it, in a few sentences."
        />
        <div className="store-editor__row">
          <TextField
            label="Calories burned"
            type="number"
            value={form.calories}
            onChange={(event) => set("calories", event.target.value)}
            fullWidth
          />
          <TextField
            label="Time"
            type="number"
            value={form.time}
            onChange={(event) => set("time", event.target.value)}
            fullWidth
          />
          <TextField select label="Time unit" value={form.timeUnit} onChange={(event) => set("timeUnit", event.target.value)} fullWidth>
            <MenuItem value="min">min</MenuItem>
            <MenuItem value="hr">hr</MenuItem>
          </TextField>
        </div>
        <div className="store-editor__row">
          <TextField select label="Who" value={form.audience} onChange={(event) => set("audience", event.target.value)} fullWidth>
            <MenuItem value="both">Everyone</MenuItem>
            <MenuItem value="men">Men</MenuItem>
            <MenuItem value="women">Women</MenuItem>
          </TextField>
          <TextField select label="Equipment" value={form.equipment} onChange={(event) => set("equipment", event.target.value)} fullWidth>
            <MenuItem value="free">Free</MenuItem>
            <MenuItem value="dumbbell">Dumbbell</MenuItem>
            <MenuItem value="resistance-band">Resistance band</MenuItem>
          </TextField>
          <TextField select label="Place" value={form.place} onChange={(event) => set("place", event.target.value)} fullWidth>
            <MenuItem value="home">Home</MenuItem>
            <MenuItem value="gym">Gym</MenuItem>
            <MenuItem value="office">Office</MenuItem>
          </TextField>
        </div>
        <TextField
          select
          label="Activity level"
          value={form.activityLevel}
          onChange={(event) => set("activityLevel", event.target.value)}
          fullWidth
          helperText="Used when this exercise is not shown for every level."
        >
          {levels.map((level: any) => (
            <MenuItem key={level.value || level._id} value={level.value || level._id}>
              {level.label || level.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Show for every activity level"
          value={form.forAllLevels ? "yes" : "no"}
          onChange={(event) => set("forAllLevels", event.target.value === "yes")}
          fullWidth
        >
          <MenuItem value="yes">Yes</MenuItem>
          <MenuItem value="no">No, only the selected level</MenuItem>
        </TextField>
      </div>
    </PageShell>
  );
}
