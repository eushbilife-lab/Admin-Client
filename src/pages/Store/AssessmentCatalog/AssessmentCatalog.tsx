import { useState } from "react";
import { Button, IconButton, MenuItem, Skeleton, TextField } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PageShell from "@core/templates/PageShell";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import Can from "@core/api-components/Can";
import ToasterService from "utils/toaster.util";
import {
  useCreateAssessmentCatalogMutation,
  useGetAllAssessmentCatalogQuery,
  useRemoveAssessmentCatalogMutation,
  useUpdateAssessmentCatalogMutation,
} from "redux/api/assessment/assessmentCatalogApi";
import "../Store.css";

type CatalogRow = {
  _id?: string;
  id?: string;
  name: string;
  key: string;
  tags?: string[];
  group?: string;
  description?: string;
  sortOrder?: number;
  status?: string;
};

const GROUPS = ["Foundation", "Stress", "Sleep", "Energy", "Immunity", "Digestion", "Heart", "Other"];

const emptyForm = {
  name: "",
  tagsText: "",
  group: "Foundation",
  description: "",
  sortOrder: 0,
  status: "published",
};

export default function AssessmentCatalog() {
  const { data, isLoading, isFetching, refetch } =
    useGetAllAssessmentCatalogQuery({});
  const [createItem] = useCreateAssessmentCatalogMutation();
  const [updateItem] = useUpdateAssessmentCatalogMutation();
  const [removeItem] = useRemoveAssessmentCatalogMutation();
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const items: CatalogRow[] = data?.items || [];

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const startEdit = (row: CatalogRow) => {
    const id = row._id || row.id || "";
    if (!id) return;
    setEditingId(id);
    setForm({
      name: row.name || "",
      tagsText: (row.tags || []).join(", "),
      group: row.group || "Foundation",
      description: row.description || "",
      sortOrder: Number(row.sortOrder) || 0,
      status: row.status || "published",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async () => {
    if (!form.name.trim()) {
      ToasterService.showError("Supplement name is required");
      return;
    }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      tags: form.tagsText
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean),
      group: form.group,
      description: form.description.trim(),
      sortOrder: Number(form.sortOrder) || 0,
      status: form.status,
    };
    try {
      if (editingId) {
        await updateItem({ id: editingId, data: payload }).unwrap();
        ToasterService.showSuccess("Catalog item updated");
      } else {
        await createItem(payload).unwrap();
        ToasterService.showSuccess("Catalog item created");
      }
      resetForm();
      void refetch();
    } catch (error: any) {
      ToasterService.showError(
        error?.response?.data?.message ||
          error?.data?.message ||
          (editingId ? "Could not update item" : "Could not create item")
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: CatalogRow) => {
    const id = row._id || row.id;
    if (!id) return;
    try {
      await removeItem(id).unwrap();
      if (editingId === id) resetForm();
      ToasterService.showSuccess("Catalog item deleted");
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
      title="Assessment catalog"
      subtitle="Supplements the quiz can recommend. If the same key exists as a published store product, the app links to it; otherwise it suggests buying from the market."
      actions={
        <div style={{ display: "flex", gap: 8 }}>
          {editingId ? (
            <Button variant="outlined" disabled={saving} onClick={resetForm}>
              Cancel edit
            </Button>
          ) : null}
          <Can module="store" action={editingId ? "edit" : "create"}>
          <Button variant="contained" disabled={saving} onClick={() => void save()}>
            {saving ? "Saving…" : editingId ? "Update item" : "Add item"}
          </Button>
          </Can>
        </div>
      }
    >
      <section className="store-section">
        <h2>{editingId ? "Edit catalog item" : "Add a catalog item"}</h2>
        <div className="store-editor__row">
          <TextField
            label="Supplement name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            fullWidth
            placeholder="Vitamin D3"
          />
          <TextField
            select
            label="Group"
            value={form.group}
            onChange={(e) => setForm((f) => ({ ...f, group: e.target.value }))}
            fullWidth
          >
            {GROUPS.map((group) => (
              <MenuItem key={group} value={group}>
                {group}
              </MenuItem>
            ))}
          </TextField>
        </div>
        <TextField
          label="Tags"
          value={form.tagsText}
          onChange={(e) => setForm((f) => ({ ...f, tagsText: e.target.value }))}
          fullWidth
          placeholder="energy, sleep, foundation"
          helperText="Comma-separated. Must match tags on assessment answers."
          style={{ marginTop: 12 }}
        />
        <TextField
          label="Description"
          value={form.description}
          onChange={(e) =>
            setForm((f) => ({ ...f, description: e.target.value }))
          }
          fullWidth
          multiline
          minRows={2}
          style={{ marginTop: 12 }}
        />
        <div className="store-editor__row" style={{ marginTop: 12 }}>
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
      </section>

      <section className="store-section" style={{ marginTop: 20 }}>
        <h2>Current catalog</h2>
        <div className="store-section-list">
          {(isLoading || isFetching) && items.length === 0
            ? Array.from({ length: 3 }).map((_, i) => (
                <article key={`sk-${i}`} className="store-section-list__row">
                  <div style={{ flex: 1 }}>
                    <Skeleton animation="wave" height={22} width="40%" />
                    <Skeleton animation="wave" height={16} width="60%" />
                  </div>
                </article>
              ))
            : null}
          {!isLoading && items.length === 0 ? (
            <p style={{ margin: 0, color: "#667066" }}>
              No catalog items yet. Add supplements the quiz can recommend.
            </p>
          ) : null}
          {items.map((row) => {
            const id = row._id || row.id || "";
            return (
              <article key={id || row.key} className="store-section-list__row">
                <div className="store-section-list__main">
                  <div>
                    <strong>{row.name}</strong>
                    <p>
                      {row.group || "Foundation"} · {(row.tags || []).join(", ") || "no tags"}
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
                    aria-label="Edit catalog item"
                    onClick={() => startEdit(row)}
                  >
                    <EditOutlinedIcon fontSize="small" />
                  </IconButton>
                  </Can>
                  <ConfirmDeleteButton
                    title="Delete catalog item"
                    message={`Delete “${row.name}”?`}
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
