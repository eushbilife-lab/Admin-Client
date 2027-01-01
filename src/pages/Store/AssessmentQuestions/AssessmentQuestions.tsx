import { useState } from "react";
import { Button, IconButton, MenuItem, Skeleton, TextField } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PageShell from "@core/templates/PageShell";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import Can from "@core/api-components/Can";
import ToasterService from "utils/toaster.util";
import {
  useCreateAssessmentQuestionMutation,
  useGetAllAssessmentQuestionsQuery,
  useRemoveAssessmentQuestionMutation,
  useUpdateAssessmentQuestionMutation,
} from "redux/api/assessment/assessmentQuestionApi";
import "../Store.css";

type OptionRow = {
  key: string;
  label: string;
  sortOrder: number;
  tagsText: string;
};

type QuestionRow = {
  _id?: string;
  id?: string;
  key: string;
  prompt: string;
  whyWeAsk?: string;
  type?: string;
  sortOrder?: number;
  status?: string;
  options?: Array<{
    key?: string;
    label?: string;
    sortOrder?: number;
    tags?: string[];
  }>;
};

const blankOption = (index = 0): OptionRow => ({
  key: "",
  label: "",
  sortOrder: index,
  tagsText: "",
});

const emptyForm = {
  prompt: "",
  whyWeAsk: "",
  type: "single",
  sortOrder: 0,
  status: "published",
  options: [blankOption(0), blankOption(1)],
};

function parseOptions(options: OptionRow[]) {
  return options
    .filter((row) => row.label.trim())
    .map((row, index) => ({
      key: row.key.trim(),
      label: row.label.trim(),
      sortOrder: Number(row.sortOrder) || index,
      tags: row.tagsText
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean),
    }));
}

export default function AssessmentQuestions() {
  const { data, isLoading, isFetching, refetch } =
    useGetAllAssessmentQuestionsQuery({});
  const [createQuestion] = useCreateAssessmentQuestionMutation();
  const [updateQuestion] = useUpdateAssessmentQuestionMutation();
  const [removeQuestion] = useRemoveAssessmentQuestionMutation();
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const items: QuestionRow[] = data?.questions || [];

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const startEdit = (row: QuestionRow) => {
    const id = row._id || row.id || "";
    if (!id) return;
    setEditingId(id);
    setForm({
      prompt: row.prompt || "",
      whyWeAsk: row.whyWeAsk || "",
      type: row.type === "multi" ? "multi" : "single",
      sortOrder: Number(row.sortOrder) || 0,
      status: row.status || "published",
      options: (row.options || []).length
        ? (row.options || []).map((option, index) => ({
            key: option.key || "",
            label: option.label || "",
            sortOrder: Number(option.sortOrder) || index,
            tagsText: (option.tags || []).join(", "),
          }))
        : [blankOption(0)],
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async () => {
    if (!form.prompt.trim()) {
      ToasterService.showError("Question prompt is required");
      return;
    }
    const options = parseOptions(form.options);
    if (!options.length) {
      ToasterService.showError("Add at least one answer option");
      return;
    }
    setSaving(true);
    const payload = {
      prompt: form.prompt.trim(),
      whyWeAsk: form.whyWeAsk.trim(),
      type: form.type,
      sortOrder: Number(form.sortOrder) || 0,
      status: form.status,
      options,
    };
    try {
      if (editingId) {
        await updateQuestion({ id: editingId, data: payload }).unwrap();
        ToasterService.showSuccess("Question updated");
      } else {
        await createQuestion(payload).unwrap();
        ToasterService.showSuccess("Question created");
      }
      resetForm();
      void refetch();
    } catch (error: any) {
      ToasterService.showError(
        error?.response?.data?.message ||
          error?.data?.message ||
          (editingId ? "Could not update question" : "Could not create question")
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: QuestionRow) => {
    const id = row._id || row.id;
    if (!id) return;
    try {
      await removeQuestion(id).unwrap();
      if (editingId === id) resetForm();
      ToasterService.showSuccess("Question deleted");
      void refetch();
    } catch (error: any) {
      ToasterService.showError(
        error?.response?.data?.message ||
          error?.data?.message ||
          "Delete failed"
      );
    }
  };

  return (
    <PageShell
      kicker="Store"
      title="Assessment questions"
      subtitle="Questions and answers for the supplements assessment. Tags on each answer drive which supplements are recommended."
      actions={
        <div style={{ display: "flex", gap: 8 }}>
          {editingId ? (
            <Button variant="outlined" disabled={saving} onClick={resetForm}>
              Cancel edit
            </Button>
          ) : null}
          <Can module="store" action={editingId ? "edit" : "create"}>
          <Button variant="contained" disabled={saving} onClick={() => void save()}>
            {saving ? "Saving…" : editingId ? "Update question" : "Add question"}
          </Button>
          </Can>
        </div>
      }
    >
      <section className="store-section">
        <h2>{editingId ? "Edit question" : "Add a question"}</h2>
        <TextField
          label="Question"
          value={form.prompt}
          onChange={(e) => setForm((f) => ({ ...f, prompt: e.target.value }))}
          fullWidth
          multiline
          minRows={2}
          placeholder="What are your top three health priorities right now?"
        />
        <TextField
          label="Why we ask"
          value={form.whyWeAsk}
          onChange={(e) => setForm((f) => ({ ...f, whyWeAsk: e.target.value }))}
          fullWidth
          multiline
          minRows={2}
          style={{ marginTop: 12 }}
        />
        <div className="store-editor__row" style={{ marginTop: 12 }}>
          <TextField
            select
            label="Answer type"
            value={form.type}
            onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
            fullWidth
          >
            <MenuItem value="single">Single choice</MenuItem>
            <MenuItem value="multi">Multiple choice</MenuItem>
          </TextField>
          <TextField
            label="Sort order"
            type="number"
            value={form.sortOrder}
            onChange={(e) =>
              setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))
            }
            fullWidth
          />
          <TextField
            select
            label="Status"
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            fullWidth
          >
            <MenuItem value="published">Published</MenuItem>
            <MenuItem value="active">Active</MenuItem>
            <MenuItem value="inactive">Inactive</MenuItem>
          </TextField>
        </div>

        <div className="store-section__head" style={{ marginTop: 16 }}>
          <div>
            <h3 style={{ margin: 0 }}>Answer options</h3>
            <p style={{ margin: "4px 0 0", color: "#667066" }}>
              Comma-separate tags such as energy, sleep, stress.
            </p>
          </div>
          <Button
            startIcon={<AddIcon />}
            onClick={() =>
              setForm((f) => ({
                ...f,
                options: [...f.options, blankOption(f.options.length)],
              }))
            }
          >
            Add option
          </Button>
        </div>
        {form.options.map((row, index) => (
          <div key={`opt-${index}`} className="store-subcard" style={{ marginTop: 10 }}>
            <div className="store-subcard__top">
              <strong>Option {index + 1}</strong>
              <IconButton
                size="small"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    options: f.options.filter((_, i) => i !== index),
                  }))
                }
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </div>
            <div className="store-editor__row">
              <TextField
                label="Answer label"
                value={row.label}
                onChange={(e) => {
                  const label = e.target.value;
                  setForm((f) => ({
                    ...f,
                    options: f.options.map((item, i) =>
                      i === index ? { ...item, label } : item
                    ),
                  }));
                }}
                fullWidth
              />
              <TextField
                label="Tags"
                value={row.tagsText}
                onChange={(e) => {
                  const tagsText = e.target.value;
                  setForm((f) => ({
                    ...f,
                    options: f.options.map((item, i) =>
                      i === index ? { ...item, tagsText } : item
                    ),
                  }));
                }}
                fullWidth
                placeholder="energy, sleep"
              />
            </div>
          </div>
        ))}
      </section>

      <section className="store-section" style={{ marginTop: 20 }}>
        <h2>Current questions</h2>
        <div className="store-section-list">
          {(isLoading || isFetching) && items.length === 0
            ? Array.from({ length: 3 }).map((_, i) => (
                <article key={`sk-${i}`} className="store-section-list__row">
                  <div style={{ flex: 1 }}>
                    <Skeleton animation="wave" height={22} width="55%" />
                    <Skeleton animation="wave" height={16} width="70%" />
                  </div>
                </article>
              ))
            : null}
          {!isLoading && items.length === 0 ? (
            <p style={{ margin: 0, color: "#667066" }}>
              No assessment questions yet. Add one above for the mobile quiz.
            </p>
          ) : null}
          {items.map((row) => {
            const id = row._id || row.id || "";
            return (
              <article key={id || row.key} className="store-section-list__row">
                <div className="store-section-list__main">
                  <div>
                    <strong>{row.prompt}</strong>
                    <p>
                      {(row.options || []).length} options · {row.type || "single"}
                    </p>
                    <code>
                      key: {row.key}
                      {id ? ` · id: ${id}` : ""}
                    </code>
                  </div>
                </div>
                <div className="store-section-list__actions">
                  <span>{row.status}</span>
                  <span>order {row.sortOrder ?? 0}</span>
                  <Can module="store" action="edit">
                  <IconButton
                    size="small"
                    aria-label="Edit question"
                    onClick={() => startEdit(row)}
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                  </Can>
                  <ConfirmDeleteButton
                    title="Delete question"
                    message={`Delete “${row.prompt}”?`}
                    onConfirm={() => remove(row)}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </PageShell>
  );
}
