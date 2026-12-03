import { useCallback, useEffect, useState } from "react";
import { Button, MenuItem, TextField } from "@mui/material";
import PageShell from "@core/templates/PageShell";
import StoreImageField from "../Store/StoreImageField";
import appReviewService from "services/appReview.service";
import ToasterService from "utils/toaster.util";
import "./AppReviews.css";

type Kind = "simple" | "beforeAfter";

type Review = {
  _id: string;
  kind: Kind;
  stars: number;
  quote: string;
  name: string;
  beforeImage: string;
  afterImage: string;
  status: string;
  sortOrder: number;
};

const blank = {
  kind: "simple" as Kind,
  stars: 5,
  quote: "",
  name: "",
  beforeImage: "",
  afterImage: "",
  status: "published",
  sortOrder: 0,
};

function messageOf(error: any) {
  return error?.data?.message || error?.response?.data?.message || "Could not save the review";
}

function Stars({ value, onPick }: { value: number; onPick?: (n: number) => void }) {
  return (
    <div className="app-review-stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={n <= value ? "is-on" : ""}
          onClick={onPick ? () => onPick(n) : undefined}
          aria-label={`${n} stars`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function ReviewCard({
  review,
}: {
  review: Pick<Review, "kind" | "stars" | "quote" | "name" | "beforeImage" | "afterImage">;
}) {
  if (review.kind === "beforeAfter") {
    return (
      <article className="app-review-card app-review-card--pair">
        <div className="app-review-pair">
          <div className="app-review-shot">
            {review.beforeImage ? <img src={review.beforeImage} alt="Before" /> : <span>Before</span>}
            <em className="app-review-tag">Before</em>
          </div>
          <div className="app-review-shot">
            {review.afterImage ? <img src={review.afterImage} alt="After" /> : <span>After</span>}
            <em className="app-review-tag app-review-tag--after">After</em>
          </div>
        </div>
        <Stars value={review.stars} />
        <p>{review.quote || "Quote"}</p>
        {review.name ? <span className="app-review-name">{review.name}</span> : null}
      </article>
    );
  }

  return (
    <article className="app-review-card">
      <Stars value={review.stars} />
      <p>{review.quote || "Quote"}</p>
      <span className="app-review-name">{review.name || "Name"}</span>
    </article>
  );
}

export default function AppReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [success, error]: any = await appReviewService.getAll();
    if (error) {
      ToasterService.showError(messageOf(error));
      return;
    }
    setReviews((success?.data?.data?.reviews || []) as Review[]);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const set = (patch: Partial<typeof blank>) => setForm((current) => ({ ...current, ...patch }));

  const reset = () => {
    setEditingId("");
    setForm(blank);
  };

  const save = async () => {
    setSaving(true);
    const [success, error]: any = editingId
      ? await appReviewService.update(editingId, form)
      : await appReviewService.create(form);
    setSaving(false);
    if (error) {
      ToasterService.showError(messageOf(error));
      return;
    }
    ToasterService.showSuccess(success?.data?.message || (editingId ? "Review updated" : "Review added"));
    reset();
    void load();
  };

  const edit = (review: Review) => {
    setEditingId(review._id);
    setForm({
      kind: review.kind,
      stars: review.stars,
      quote: review.quote,
      name: review.name || "",
      beforeImage: review.beforeImage || "",
      afterImage: review.afterImage || "",
      status: review.status || "published",
      sortOrder: Number(review.sortOrder) || 0,
    });
  };

  const remove = async (review: Review) => {
    if (!window.confirm("Delete this review?")) return;
    const [, error]: any = await appReviewService.remove(review._id);
    if (error) {
      ToasterService.showError(messageOf(error));
      return;
    }
    if (editingId === review._id) reset();
    void load();
  };

  return (
    <PageShell
      kicker="Feedback"
      title="Reviews"
      subtitle="Simple quote cards, and before/after cards. Published ones show in the app."
    >
      <div className="app-reviews">
        <div className="app-reviews__form">
          <TextField
            select
            label="Type"
            value={form.kind}
            onChange={(event) => set({ kind: event.target.value as Kind })}
          >
            <MenuItem value="simple">Simple review</MenuItem>
            <MenuItem value="beforeAfter">Before and after</MenuItem>
          </TextField>
          <div>
            <div>Stars</div>
            <Stars value={form.stars} onPick={(stars) => set({ stars })} />
          </div>
          <TextField
            label="Quote"
            value={form.quote}
            multiline
            minRows={3}
            onChange={(event) => set({ quote: event.target.value })}
          />
          <TextField
            label={form.kind === "simple" ? "Name" : "Name (optional)"}
            value={form.name}
            onChange={(event) => set({ name: event.target.value })}
          />
          {form.kind === "beforeAfter" ? (
            <>
              <StoreImageField
                label="Before image"
                folder="reviews"
                value={form.beforeImage}
                onChange={(beforeImage) => set({ beforeImage })}
              />
              <StoreImageField
                label="After image"
                folder="reviews"
                value={form.afterImage}
                onChange={(afterImage) => set({ afterImage })}
              />
            </>
          ) : null}
          <TextField
            select
            label="Status"
            value={form.status}
            onChange={(event) => set({ status: event.target.value })}
          >
            <MenuItem value="published">Published</MenuItem>
            <MenuItem value="draft">Draft</MenuItem>
          </TextField>
          <TextField
            label="Order"
            type="number"
            value={form.sortOrder}
            onChange={(event) => set({ sortOrder: Number(event.target.value) || 0 })}
            helperText="Lower numbers show first in the app."
          />
          <div className="app-reviews__actions">
            <Button variant="contained" disabled={saving} onClick={() => void save()}>
              {editingId ? "Update review" : "Add review"}
            </Button>
            {editingId ? (
              <Button disabled={saving} onClick={reset}>
                Cancel
              </Button>
            ) : null}
          </div>
        </div>

        <div className="app-reviews__stage">
          <ReviewCard review={form} />
        </div>

        <div className="app-reviews__list">
          {reviews.length === 0 ? (
            <p className="app-reviews__empty">No reviews yet.</p>
          ) : (
            reviews.map((review) => (
              <div key={review._id}>
                <ReviewCard review={review} />
                <div className="app-reviews__actions">
                  <Button size="small" onClick={() => edit(review)}>
                    Edit
                  </Button>
                  <Button size="small" color="error" onClick={() => void remove(review)}>
                    Delete
                  </Button>
                  {review.status === "draft" ? <span>Draft</span> : null}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </PageShell>
  );
}
