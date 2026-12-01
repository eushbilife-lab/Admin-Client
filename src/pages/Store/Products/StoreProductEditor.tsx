import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button, IconButton, MenuItem, TextField } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import PageShell from "@core/templates/PageShell";
import CircleLoader from "@core/basic-components/CircleLoader";
import { useAppDispatch, useAppSelector } from "redux/hooks";
import storeProductService from "services/storeProduct.service";
import storeCategoryService from "services/storeCategory.service";
import storeSupplementTypeService from "services/storeSupplementType.service";
import { storeProductActions } from "redux/slices/storeProduct";
import ToasterService from "utils/toaster.util";
import StoreImageField from "../StoreImageField";
import DynamicProductFields, {
  parseCustomFields,
  type DynamicField,
} from "./DynamicProductFields";
import SupplementProductForm, {
  emptySupplementDetails,
  parseSupplementDetails,
  type SupplementDetails,
} from "./SupplementProductForm";
import "../Store.css";

type RatingBreakdown = {
  star5: number;
  star4: number;
  star3: number;
  star2: number;
  star1: number;
};

const emptyRatingBreakdown = (): RatingBreakdown => ({
  star5: 0,
  star4: 0,
  star3: 0,
  star2: 0,
  star1: 0,
});

function readRatingBreakdown(value: any): RatingBreakdown {
  const next = emptyRatingBreakdown();
  if (!value || typeof value !== "object") return next;
  (Object.keys(next) as (keyof RatingBreakdown)[]).forEach((key) => {
    next[key] = Math.max(0, Number(value[key]) || 0);
  });
  return next;
}

type VariantRow = {
  key: string;
  label: string;
  bottles: number;
  sku: string;
  price: number;
  compareAtPrice: number | "";
  stock: number;
  imageUrl: string;
  isDefault: boolean;
  badgeText: string;
  isPopular: boolean;
};

type IngredientRow = {
  name: string;
  scientificName: string;
  description: string;
  imageUrl: string;
};

type BenefitRow = { title: string; description: string; iconUrl: string };
type TrustChipRow = { label: string; iconUrl: string };
type HowToRow = { step: number; title: string; description: string };
type FaqRow = { question: string; answer: string };
type TestimonialRow = {
  name: string;
  age: number | "";
  quote: string;
  rating: number;
  imageUrl: string;
};

const emptyVariant = (index = 0, supplement = false): VariantRow => ({
  key: "",
  label: supplement ? "30 Days" : index === 0 ? "1 Bottle" : `${index + 1} Bottles`,
  bottles: index + 1,
  sku: "",
  price: 0,
  compareAtPrice: "",
  stock: 0,
  imageUrl: "",
  isDefault: index === 0,
  badgeText: supplement && index === 0 ? "Standard Price" : "",
  isPopular: false,
});

const emptyIngredient = (): IngredientRow => ({
  name: "",
  scientificName: "",
  description: "",
  imageUrl: "",
});

const emptyBenefit = (): BenefitRow => ({
  title: "",
  description: "",
  iconUrl: "",
});

const emptyTrustChip = (label = ""): TrustChipRow => ({
  label,
  iconUrl: "",
});

const emptyHowTo = (step = 1): HowToRow => ({
  step,
  title: "",
  description: "",
});

const emptyFaq = (): FaqRow => ({ question: "", answer: "" });

const emptyTestimonial = (): TestimonialRow => ({
  name: "",
  age: "",
  quote: "",
  rating: 5,
  imageUrl: "",
});

function parseTrustChips(list?: any[]): TrustChipRow[] {
  if (!Array.isArray(list) || !list.length) return [emptyTrustChip()];
  return list.map((row) => {
    if (typeof row === "string") return emptyTrustChip(row);
    return {
      label: String(row?.label || row?.title || row?.name || "").trim(),
      iconUrl: String(row?.iconUrl || row?.imageUrl || "").trim(),
    };
  });
}

const DEFAULT_HIGHLIGHTS: TrustChipRow[] = [
  emptyTrustChip("Free Delivery"),
  emptyTrustChip("Tested Clinically"),
  emptyTrustChip("100% Organic"),
  emptyTrustChip("Herbal Fusion"),
];

const DEFAULT_CERTIFICATIONS: TrustChipRow[] = [
  emptyTrustChip("Gluten Free"),
  emptyTrustChip("No Artificial Flavours"),
  emptyTrustChip("Plant Based"),
  emptyTrustChip("100% Vegan"),
  emptyTrustChip("Non GMO"),
  emptyTrustChip("No Artificial Colors"),
];

export default function StoreProductEditor() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { product, loading } = useAppSelector((state) => state.storeProduct);
  const isNew = !id || id === "new";
  const initialCategory = searchParams.get("category")
    ? String(searchParams.get("category"))
    : isNew
      ? "supplements"
      : "supper_foods";

  const [name, setName] = useState("");
  const [headline, setHeadline] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [supplementTypeId, setSupplementTypeId] = useState("");
  const [assessmentTagsText, setAssessmentTagsText] = useState("");
  const [supplementTypes, setSupplementTypes] = useState<
    { id: string; label: string; status?: string }[]
  >([]);
  const [categoryOptions, setCategoryOptions] = useState<
    { key: string; label: string }[]
  >([
    { key: "supper_foods", label: "Supper Foods" },
    { key: "supplements", label: "Supplements" },
  ]);
  const [status, setStatus] = useState("published");
  const [currency, setCurrency] = useState("PKR");
  const [badgeText, setBadgeText] = useState("Sale");
  const [color, setColor] = useState("");
  const [rating, setRating] = useState(4.8);
  const [ratingCount, setRatingCount] = useState(0);
  const [ratingBreakdown, setRatingBreakdown] = useState<RatingBreakdown>(emptyRatingBreakdown);
  const [imageUrl, setImageUrl] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [beforeAfterImages, setBeforeAfterImages] = useState<string[]>([]);
  const [highlights, setHighlights] = useState<TrustChipRow[]>(DEFAULT_HIGHLIGHTS);
  const [certifications, setCertifications] =
    useState<TrustChipRow[]>(DEFAULT_CERTIFICATIONS);
  const [sku, setSku] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [variants, setVariants] = useState<VariantRow[]>([
    emptyVariant(0, initialCategory.toLowerCase().includes("supplement")),
  ]);
  const [ingredients, setIngredients] = useState<IngredientRow[]>([
    emptyIngredient(),
  ]);
  const [benefits, setBenefits] = useState<BenefitRow[]>([emptyBenefit()]);
  const [howToUse, setHowToUse] = useState<HowToRow[]>([
    emptyHowTo(1),
    emptyHowTo(2),
    emptyHowTo(3),
    emptyHowTo(4),
  ]);
  const [faqs, setFaqs] = useState<FaqRow[]>([emptyFaq()]);
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>([
    emptyTestimonial(),
  ]);
  const [saving, setSaving] = useState(false);
  const [customFields, setCustomFields] = useState<DynamicField[]>([]);
  const [supplementDetails, setSupplementDetails] = useState<SupplementDetails>(
    emptySupplementDetails()
  );
  const isSupplement = category.toLowerCase().includes("supplement");

  useEffect(() => {
    if (!isNew && id) storeProductService.get(id, dispatch);
    return () => {
      dispatch(storeProductActions.setProduct(null));
    };
  }, [dispatch, id, isNew]);

  useEffect(() => {
    storeCategoryService.getAll({}).then(([success]: any) => {
      const list = success?.data?.data?.categories || [];
      if (!list.length) return;
      setCategoryOptions(
        list.map((c: any) => ({ key: c.key, label: c.label || c.key }))
      );
    });
    storeSupplementTypeService.getAll({}).then(([success]: any) => {
      const list = success?.data?.data?.supplementTypes || [];
      setSupplementTypes(
        list.map((row: any) => ({
          id: String(row._id || row.id || ""),
          label: row.label || row.key,
          status: row.status,
        }))
      );
    });
  }, []);

  useEffect(() => {
    if (!product || isNew) return;
    setName(product.name || "");
    setHeadline(product.headline || "");
    setShortDescription(product.shortDescription || "");
    setDescription(product.description || "");
    setCategory(product.category || "supper_foods");
    setSupplementTypeId(
      String(product.supplementTypeId || product.supplementType?.id || "")
    );
    setAssessmentTagsText(
      Array.isArray(product.assessmentTags)
        ? product.assessmentTags.map(String).filter(Boolean).join(", ")
        : ""
    );
    setStatus(product.status || "published");
    setCurrency(product.currency || "PKR");
    setBadgeText(product.badgeText || "");
    setColor(product.color || "");
    setRating(Number(product.rating) || 0);
    setRatingCount(Number(product.ratingCount) || 0);
    setRatingBreakdown(readRatingBreakdown(product.ratingBreakdown));
    setImageUrl(product.imageUrl || "");
    {
      const gallery = Array.isArray(product.images)
        ? product.images.map(String).filter(Boolean)
        : [];
      const primary = String(product.imageUrl || "").trim();
      setImages(
        primary && !gallery.includes(primary) ? [primary, ...gallery] : gallery
      );
    }
    setBeforeAfterImages(
      Array.isArray(product.beforeAfterImages)
        ? product.beforeAfterImages.map(String).filter(Boolean)
        : []
    );
    setHighlights(
      Array.isArray(product.highlights) && product.highlights.length
        ? parseTrustChips(product.highlights)
        : [emptyTrustChip()]
    );
    setCertifications(
      Array.isArray(product.certifications) && product.certifications.length
        ? parseTrustChips(product.certifications)
        : [emptyTrustChip()]
    );
    setSku(product.sku || "");
    setIsFeatured(Boolean(product.isFeatured));

    if (Array.isArray(product.variants) && product.variants.length) {
      setVariants(
        product.variants.map((v: any, i: number) => ({
          key: v.key || "",
          label: v.label || `Option ${i + 1}`,
          bottles: Number(v.bottles) || 1,
          sku: v.sku || "",
          price: Number(v.price) || 0,
          compareAtPrice:
            v.compareAtPrice != null ? Number(v.compareAtPrice) : "",
          stock: Number(v.stock) || 0,
          imageUrl: v.imageUrl || "",
          isDefault: Boolean(v.isDefault),
          badgeText: v.badgeText || "",
          isPopular: Boolean(v.isPopular),
        }))
      );
    } else {
      setVariants([
        {
          ...emptyVariant(0),
          price: Number(product.price) || 0,
          compareAtPrice:
            product.compareAtPrice != null ? Number(product.compareAtPrice) : "",
          stock: Number(product.stock) || 0,
          sku: product.sku || "",
          imageUrl: product.imageUrl || "",
          isDefault: true,
          badgeText: "",
          isPopular: false,
        },
      ]);
    }

    setIngredients(
      product.ingredients?.length
        ? product.ingredients.map((row: any) => ({
            name: row.name || "",
            scientificName: row.scientificName || "",
            description: row.description || "",
            imageUrl: row.imageUrl || "",
          }))
        : [emptyIngredient()]
    );
    setBenefits(
      product.benefits?.length
        ? product.benefits.map((row: any) => ({
            title: row.title || "",
            description: row.description || "",
            iconUrl: row.iconUrl || "",
          }))
        : [emptyBenefit()]
    );
    setHowToUse(
      product.howToUse?.length
        ? product.howToUse.map((row: any, i: number) => ({
            step: Number(row.step) || i + 1,
            title: row.title || "",
            description: row.description || "",
          }))
        : [emptyHowTo(1)]
    );
    setFaqs(
      product.faqs?.length
        ? product.faqs.map((row: any) => ({
            question: row.question || "",
            answer: row.answer || "",
          }))
        : [emptyFaq()]
    );
    setTestimonials(
      product.testimonials?.length
        ? product.testimonials.map((row: any) => ({
            name: row.name || "",
            age: row.age != null ? Number(row.age) : "",
            quote: row.quote || "",
            rating: Number(row.rating) || 5,
            imageUrl: row.imageUrl || "",
          }))
        : [emptyTestimonial()]
    );
    setCustomFields(parseCustomFields(product.customFields));
    setSupplementDetails(parseSupplementDetails(product.supplementDetails));
  }, [product, isNew]);

  const defaultVariant = useMemo(
    () => variants.find((v) => v.isDefault) || variants[0],
    [variants]
  );

  const previewDiscount = useMemo(() => {
    if (!defaultVariant) return null;
    const price = Number(defaultVariant.price) || 0;
    const compare =
      defaultVariant.compareAtPrice === ""
        ? 0
        : Number(defaultVariant.compareAtPrice) || 0;
    if (!compare || compare <= price) return null;
    return Math.round(((compare - price) / compare) * 100);
  }, [defaultVariant]);

  const updateVariant = (index: number, patch: Partial<VariantRow>) => {
    setVariants((prev) =>
      prev.map((row, i) => {
        if (i !== index) {
          if (patch.isDefault) return { ...row, isDefault: false };
          return row;
        }
        return { ...row, ...patch };
      })
    );
  };

  const save = async () => {
    if (!name.trim()) {
      ToasterService.showError("Name is required");
      return;
    }
    const cleanVariants = variants
      .filter((v) => v.label.trim())
      .map((v) => ({
        ...v,
        label: v.label.trim(),
        price: Number(v.price) || 0,
        compareAtPrice:
          v.compareAtPrice === "" ? null : Number(v.compareAtPrice) || null,
        stock: Number(v.stock) || 0,
        bottles: Math.max(1, Number(v.bottles) || 1),
      }));
    if (!cleanVariants.length) {
      ToasterService.showError("Add at least one bottle / price variant");
      return;
    }

    const gallery = isSupplement
      ? imageUrl.trim()
        ? [imageUrl.trim()]
        : []
      : [...images];
    if (!isSupplement && imageUrl.trim() && !gallery.includes(imageUrl.trim())) {
      gallery.unshift(imageUrl.trim());
    }

    const payload = {
      name: name.trim(),
      headline: headline.trim(),
      shortDescription: shortDescription.trim(),
      description: isSupplement ? shortDescription.trim() : description.trim(),
      category,
      supplementTypeId: isSupplement ? supplementTypeId || null : null,
      assessmentTags: isSupplement
        ? assessmentTagsText
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean)
        : [],
      status,
      currency,
      badgeText: badgeText.trim(),
      color: color.trim(),
      rating: Number(rating) || 0,
      ratingCount: Number(ratingCount) || 0,
      ratingBreakdown,
      imageUrl: imageUrl.trim() || gallery[0] || "",
      images: gallery,
      beforeAfterImages,
      highlights: highlights
        .filter((row) => row.label.trim())
        .map((row) => ({
          label: row.label.trim(),
          iconUrl: row.iconUrl.trim(),
        })),
      certifications: certifications
        .filter((row) => row.label.trim())
        .map((row) => ({
          label: row.label.trim(),
          iconUrl: row.iconUrl.trim(),
        })),
      sku: sku.trim() || cleanVariants[0]?.sku || "",
      isFeatured,
      variants: cleanVariants,
      ingredients: ingredients
        .filter((row) => row.name.trim())
        .map((row) => ({
          name: row.name.trim(),
          scientificName: row.scientificName.trim(),
          description: row.description.trim(),
          imageUrl: row.imageUrl.trim(),
        })),
      benefits: benefits
        .filter((row) => row.title.trim())
        .map((row) => ({
          title: row.title.trim(),
          description: isSupplement ? "" : row.description.trim(),
          iconUrl: row.iconUrl.trim(),
        })),
      howToUse: howToUse
        .filter((row) => row.title.trim())
        .map((row, i) => ({
          step: Number(row.step) || i + 1,
          title: row.title.trim(),
          description: row.description.trim(),
        })),
      faqs: faqs
        .filter((row) => row.question.trim() && row.answer.trim())
        .map((row) => ({
          question: row.question.trim(),
          answer: row.answer.trim(),
        })),
      testimonials: testimonials
        .filter((row) => row.name.trim() && row.quote.trim())
        .map((row) => ({
          name: row.name.trim(),
          age: row.age === "" ? null : Number(row.age) || null,
          quote: row.quote.trim(),
          rating: Number(row.rating) || 5,
          imageUrl: row.imageUrl.trim(),
        })),
      supplementDetails: isSupplement
        ? (() => {
            const ingredientLines = supplementDetails.ingredients
              .map((line) => line.trim())
              .filter(Boolean);
            return {
              bannerImageUrl: supplementDetails.bannerImageUrl.trim(),
              pageQuestion: supplementDetails.pageQuestion.trim(),
              fitFor: supplementDetails.fitFor
                .filter(
                  (row) =>
                    row.title.trim() ||
                    row.description.trim() ||
                    row.imageUrl.trim() ||
                    row.bannerImageUrl.trim()
                )
                .map((row) => ({
                  title: row.title.trim(),
                  description: row.description.trim(),
                  imageUrl: row.imageUrl.trim(),
                  bannerImageUrl: row.bannerImageUrl.trim(),
                })),
              transparency: supplementDetails.transparency
                .filter((row) => row.title.trim() || row.imageUrl.trim())
                .map((row) => ({
                  title: row.title.trim(),
                  imageUrl: row.imageUrl.trim(),
                })),
              interactionsIntro: supplementDetails.interactionsIntro.trim(),
              interactions: supplementDetails.interactions
                .filter(
                  (row) => row.medication.trim() || row.note.trim() || row.imageUrl.trim()
                )
                .map((row) => ({
                  medication: row.medication.trim(),
                  note: row.note.trim(),
                  imageUrl: row.imageUrl.trim(),
                })),
              research: supplementDetails.research.trim(),
              howToTake: supplementDetails.howToTake.trim(),
              whyItWorks: supplementDetails.whyItWorks.trim(),
              whenToTake: supplementDetails.whenToTake.trim(),
              infoTitle: supplementDetails.infoTitle.trim(),
              infoImageUrl: supplementDetails.infoImageUrl.trim(),
              servingSize: supplementDetails.servingSize.trim(),
              facts: supplementDetails.facts
                .filter((row) => row.name.trim() || row.amount.trim() || row.dailyValue.trim())
                .map((row) => ({
                  name: row.name.trim(),
                  amount: row.amount.trim(),
                  dailyValue: row.dailyValue.trim(),
                })),
              factsImageUrl: supplementDetails.factsImageUrl.trim(),
              ingredients: ingredientLines,
              otherIngredients: ingredientLines.join("\n"),
              factsNote: supplementDetails.factsNote.trim(),
              closingTitle: supplementDetails.closingTitle.trim(),
              closingText: supplementDetails.closingText.trim(),
              closingImageUrl: supplementDetails.closingImageUrl.trim(),
              closingButtonLabel: supplementDetails.closingButtonLabel.trim(),
            };
          })()
        : undefined,
      customFields: customFields
        .filter((field) => field.label.trim())
        .map((field) => ({
          id: field.id,
          type: field.type,
          label: field.label.trim(),
          placeholder: field.placeholder.trim(),
          options: field.options,
          value: field.value,
          values: field.values,
        })),
    };

    setSaving(true);
    const [success, error] = isNew
      ? await storeProductService.create(payload, dispatch)
      : await storeProductService.update(String(id), payload, dispatch);
    setSaving(false);
    if (error) {
      const err = error as any;
      ToasterService.showError(
        err?.data?.message || err?.response?.data?.message || "Save failed"
      );
      return;
    }
    ToasterService.showSuccess(isNew ? "Product created" : "Product updated");
    const nextId = (success as any)?.data?.data?.product?._id || (success as any)?.data?.data?._id;
    navigate(nextId ? `/store/products/${nextId}` : "/store/products");
  };

  return (
    <PageShell
      kicker="Store"
      title={
        isSupplement
          ? isNew
            ? "New supplement"
            : "Edit supplement"
          : isNew
            ? "New super food"
            : "Edit super food"
      }
      subtitle={
        isSupplement
          ? "Same sections as the supplement detail page, from the product card through the assessment button."
          : "Super food form only. Packs, gallery, ingredients, benefits, how to use, FAQs, and reviews."
      }
      actions={
        <>
          <Button onClick={() => navigate("/store/products")}>Cancel</Button>
          <Button variant="contained" disabled={saving} onClick={save}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      {loading && !isNew ? <CircleLoader /> : null}

      <div className="store-editor">
        <div className="store-form-switch" role="tablist">
          <button
            type="button"
            className={isSupplement ? "" : "is-active"}
            onClick={() => {
              if (category.toLowerCase().includes("supplement")) {
                setCategory("supper_foods");
              }
            }}
          >
            <strong>Super food form</strong>
            <span>Simple food product: packs, ingredients, benefits, how to use, and reviews.</span>
          </button>
          <button
            type="button"
            className={isSupplement ? "is-active" : ""}
            onClick={() => setCategory("supplements")}
          >
            <strong>Supplement form</strong>
            <span>Separate form: right for you, formula, interactions, and supplement facts.</span>
          </button>
        </div>

        {isSupplement ? (
          <section className="store-section">
            <h2>Product card</h2>
            <p>The top of the supplement page: name, description, and photo.</p>
            <TextField
              label="Product name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
              placeholder="CoQ10"
            />
            <TextField
              select
              label="Supplement type"
              value={supplementTypeId}
              onChange={(e) => setSupplementTypeId(e.target.value)}
              fullWidth
              helperText="Managed under Store → Supplement types. Shown on GET /store/products/{id}?type=supplements as supplementTypeId and supplementType."
            >
              <MenuItem value="">None</MenuItem>
              {supplementTypes
                .filter(
                  (row) =>
                    row.id &&
                    (row.status !== "inactive" || row.id === supplementTypeId)
                )
                .map((row) => (
                  <MenuItem key={row.id} value={row.id}>
                    {row.label}
                  </MenuItem>
                ))}
            </TextField>
            <TextField
              label="Assessment tags"
              value={assessmentTagsText}
              onChange={(e) => setAssessmentTagsText(e.target.value)}
              fullWidth
              placeholder="energy, sleep, stress, foundation"
              helperText="Comma-separated. Used by the supplements assessment to recommend this product."
            />
            <TextField
              label="Description"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              fullWidth
              multiline
              minRows={3}
              placeholder="CoQ10 helps you maintain healthy, energized cells that are essential for heart health & peak fitness performance."
            />
            <StoreImageField
              label="Product photo"
              value={imageUrl}
              onChange={setImageUrl}
            />
            <TextField
              label="Product color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              fullWidth
              placeholder="#9FC53A"
              helperText="Hex color. Mobile uses this to tint the product."
              InputProps={{
                startAdornment: (
                  <input
                    type="color"
                    aria-label="Pick product color"
                    value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#9FC53A"}
                    onChange={(e) => setColor(e.target.value.toUpperCase())}
                    style={{
                      width: 28,
                      height: 28,
                      marginRight: 8,
                      padding: 0,
                      border: "none",
                      background: "transparent",
                    }}
                  />
                ),
              }}
            />
          </section>
        ) : null}

        {isSupplement ? null : (
        <section className="store-section">
          <h2>Super food</h2>
          <TextField
            label="Product name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            fullWidth
            placeholder="Gallzen Capsules"
          />
          <TextField
            label="Headline / tagline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            fullWidth
            placeholder="Flow Better, Digest Faster"
          />
          <TextField label="Short description (card)" value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} fullWidth multiline minRows={2} />
          <TextField
            label="Full description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            fullWidth
            multiline
            minRows={4}
          />
          <div className="store-editor__row">
            <TextField
              select
              label="Shop section"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              fullWidth
              helperText="Managed under Store → Sections (All / Supper Foods / Supplements / more)"
            >
              {categoryOptions.map((opt) => (
                <MenuItem key={opt.key} value={opt.key}>
                  {opt.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} fullWidth>
              <MenuItem value="published">Published</MenuItem>
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="draft">Draft</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
            <TextField label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} fullWidth />
          </div>
          <div className="store-editor__row">
            <TextField label="Badge text" value={badgeText} onChange={(e) => setBadgeText(e.target.value)} fullWidth placeholder="Sale" />
            <TextField
              label="Product color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              fullWidth
              placeholder="#9FC53A"
              helperText="Hex color. Mobile uses this to tint the product."
              InputProps={{
                startAdornment: (
                  <input
                    type="color"
                    aria-label="Pick product color"
                    value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#9FC53A"}
                    onChange={(e) => setColor(e.target.value.toUpperCase())}
                    style={{
                      width: 28,
                      height: 28,
                      marginRight: 8,
                      padding: 0,
                      border: "none",
                      background: "transparent",
                    }}
                  />
                ),
              }}
            />
            <TextField label="Rating" type="number" inputProps={{ step: 0.1, min: 0, max: 5 }} value={rating} onChange={(e) => setRating(Number(e.target.value))} fullWidth />
            <TextField label="Rating count" type="number" value={ratingCount} onChange={(e) => setRatingCount(Number(e.target.value))} fullWidth helperText="Shown as “Based on 48 Ratings”" />
          </div>
          <div className="store-editor__row">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const key = `star${star}` as keyof RatingBreakdown;
              return (
                <TextField
                  key={key}
                  label={`${star} star`}
                  type="number"
                  value={ratingBreakdown[key]}
                  onChange={(e) =>
                    setRatingBreakdown((current) => ({
                      ...current,
                      [key]: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  fullWidth
                />
              );
            })}
          </div>
          <label className="store-check">
            <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
            Featured on Store home
          </label>
        </section>
        )}

        {isSupplement ? null : (
        <>
        <section className="store-section">
          <div className="store-section__head">
            <div>
              <h2>Bottle packs & prices</h2>
              <p>Like Gallzen / Keto Water — each pack has its own price, compare-at (strikethrough), and stock.</p>
            </div>
            <Button startIcon={<AddIcon />} onClick={() => setVariants((v) => [...v, emptyVariant(v.length)])}>
              Add pack
            </Button>
          </div>
          {previewDiscount != null ? (
            <p className="store-discount-hint">Default pack discount: {previewDiscount}% off</p>
          ) : null}
          {variants.map((row, index) => (
            <div key={`variant-${index}`} className="store-subcard">
              <div className="store-subcard__top">
                <strong>Pack {index + 1}</strong>
                <div className="store-subcard__actions">
                  <label className="store-check">
                    <input
                      type="checkbox"
                      checked={row.isDefault}
                      onChange={() => updateVariant(index, { isDefault: true })}
                    />
                    Default
                  </label>
                  {variants.length > 1 ? (
                    <IconButton size="small" onClick={() => setVariants((v) => v.filter((_, i) => i !== index))}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  ) : null}
                </div>
              </div>
              <div className="store-editor__row">
                <TextField label="Label" value={row.label} onChange={(e) => updateVariant(index, { label: e.target.value })} fullWidth placeholder="1 Bottle / 2 Bottles" />
                <TextField label="Bottles" type="number" value={row.bottles} onChange={(e) => updateVariant(index, { bottles: Number(e.target.value) })} fullWidth />
                <TextField label="SKU" value={row.sku} onChange={(e) => updateVariant(index, { sku: e.target.value })} fullWidth />
              </div>
              <div className="store-editor__row">
                <TextField label="Sale price (Rs)" type="number" value={row.price} onChange={(e) => updateVariant(index, { price: Number(e.target.value) })} fullWidth />
                <TextField
                  label="Compare-at / MRP"
                  type="number"
                  value={row.compareAtPrice}
                  onChange={(e) =>
                    updateVariant(index, {
                      compareAtPrice: e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                  fullWidth
                  helperText="Strikethrough price (e.g. 4000 → 2990)"
                />
                <TextField label="Stock" type="number" value={row.stock} onChange={(e) => updateVariant(index, { stock: Number(e.target.value) })} fullWidth />
              </div>
              <StoreImageField
                label="Pack image"
                value={row.imageUrl}
                onChange={(url) => updateVariant(index, { imageUrl: url })}
                helperText="Shown when this bottle option is selected"
              />
            </div>
          ))}
        </section>

        <section className="store-section">
          <h2>Gallery</h2>
          <StoreImageField
            label="Product images"
            value={imageUrl}
            onChange={setImageUrl}
            values={images}
            onChangeMany={setImages}
            multiple
            helperText="Upload carousel photos — click Set primary for the main image"
          />
          <StoreImageField
            label="Before & after"
            values={beforeAfterImages}
            onChangeMany={setBeforeAfterImages}
            multiple
          />
        </section>

        <section className="store-section">
          <div className="store-section__head">
            <div>
              <h2>Trust highlights</h2>
              <p>Chips like Free Delivery, Tested Clinically — each with an icon.</p>
            </div>
            <Button
              startIcon={<AddIcon />}
              onClick={() => setHighlights((rows) => [...rows, emptyTrustChip()])}
            >
              Add highlight
            </Button>
          </div>
          {highlights.map((row, index) => (
            <div key={`hl-${index}`} className="store-subcard">
              <div className="store-subcard__top">
                <strong>Highlight {index + 1}</strong>
                <IconButton
                  size="small"
                  onClick={() =>
                    setHighlights((rows) => rows.filter((_, i) => i !== index))
                  }
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </div>
              <TextField
                label="Label"
                value={row.label}
                onChange={(e) =>
                  setHighlights((rows) =>
                    rows.map((r, i) =>
                      i === index ? { ...r, label: e.target.value } : r
                    )
                  )
                }
                fullWidth
                placeholder="Free Delivery"
              />
              <StoreImageField
                label="Icon"
                value={row.iconUrl}
                onChange={(url) =>
                  setHighlights((rows) =>
                    rows.map((r, i) =>
                      i === index ? { ...r, iconUrl: url } : r
                    )
                  )
                }
                folder="store"
                helperText="Square icon / badge image for this highlight"
              />
            </div>
          ))}
        </section>
        </>
        )}

        {isSupplement ? (
          <SupplementProductForm
            benefits={benefits}
            onBenefits={setBenefits}
            details={supplementDetails}
            onDetails={setSupplementDetails}
            afterBenefits={
              <section className="store-section">
                <div className="store-section__head">
                  <div>
                    <h2>Packs and prices</h2>
                    <p>Each row is a pack, such as 30 Days, with its price, strike price, and badge.</p>
                  </div>
                  <Button
                    startIcon={<AddIcon />}
                    onClick={() => setVariants((rows) => [...rows, emptyVariant(rows.length, true)])}
                  >
                    Add pack
                  </Button>
                </div>
                {variants.map((row, index) => {
                  const compare = row.compareAtPrice === "" ? 0 : Number(row.compareAtPrice);
                  const off =
                    compare > Number(row.price)
                      ? Math.round(((compare - Number(row.price)) / compare) * 100)
                      : null;
                  return (
                    <div key={`pack-${index}`} className="store-subcard">
                      <div className="store-subcard__top">
                        <strong>Pack {index + 1}</strong>
                        <div className="store-subcard__actions">
                          <label className="store-check">
                            <input
                              type="checkbox"
                              checked={row.isPopular}
                              onChange={(e) => updateVariant(index, { isPopular: e.target.checked })}
                            />
                            Most popular
                          </label>
                          {variants.length > 1 ? (
                            <IconButton
                              size="small"
                              onClick={() => setVariants((rows) => rows.filter((_, i) => i !== index))}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          ) : null}
                        </div>
                      </div>
                      <StoreImageField
                        label="Pack icon"
                        value={row.imageUrl}
                        onChange={(imageUrl) => updateVariant(index, { imageUrl })}
                      />
                      <div className="store-editor__row">
                        <TextField
                          label="Duration"
                          value={row.label}
                          onChange={(e) => updateVariant(index, { label: e.target.value })}
                          fullWidth
                          placeholder="30 Days"
                        />
                        <TextField
                          label="Badge"
                          value={row.badgeText}
                          onChange={(e) => updateVariant(index, { badgeText: e.target.value })}
                          fullWidth
                          placeholder={off ? `${off}% OFF` : "Standard Price"}
                          helperText={off ? `Discount from the prices is ${off}% OFF` : "Shown when there is no discount"}
                        />
                      </div>
                      <div className="store-editor__row">
                        <TextField
                          label="Price (Rs)"
                          type="number"
                          value={row.price}
                          onChange={(e) => updateVariant(index, { price: Number(e.target.value) })}
                          fullWidth
                        />
                        <TextField
                          label="Strike price"
                          type="number"
                          value={row.compareAtPrice}
                          onChange={(e) =>
                            updateVariant(index, {
                              compareAtPrice: e.target.value === "" ? "" : Number(e.target.value),
                            })
                          }
                          fullWidth
                        />
                        <TextField
                          label="Stock"
                          type="number"
                          value={row.stock}
                          onChange={(e) => updateVariant(index, { stock: Number(e.target.value) })}
                          fullWidth
                        />
                      </div>
                    </div>
                  );
                })}
              </section>
            }
            beforeClosing={
              <section className="store-section">
                <div className="store-section__head">
                  <div>
                    <h2>Customer reviews</h2>
                    <p>Name, stars, and the review text shown on the page.</p>
                  </div>
                  <Button
                    startIcon={<AddIcon />}
                    onClick={() => setTestimonials((rows) => [...rows, emptyTestimonial()])}
                  >
                    Add review
                  </Button>
                </div>
                <div className="store-editor__row">
                  <TextField
                    label="Rating"
                    type="number"
                    inputProps={{ step: 0.1, min: 0, max: 5 }}
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    fullWidth
                  />
                  <TextField
                    label="Rating count"
                    type="number"
                    value={ratingCount}
                    onChange={(e) => setRatingCount(Number(e.target.value))}
                    fullWidth
                    helperText="Shown as “Based on 48 Ratings”"
                  />
                </div>
                <div className="store-editor__row">
                  {([5, 4, 3, 2, 1] as const).map((star) => {
                    const key = `star${star}` as keyof RatingBreakdown;
                    return (
                      <TextField
                        key={key}
                        label={`${star} star`}
                        type="number"
                        value={ratingBreakdown[key]}
                        onChange={(e) =>
                          setRatingBreakdown((current) => ({
                            ...current,
                            [key]: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        fullWidth
                      />
                    );
                  })}
                </div>
                {testimonials.map((row, index) => (
                  <div key={`rev-${index}`} className="store-subcard">
                    <div className="store-subcard__top">
                      <strong>Review {index + 1}</strong>
                      <IconButton
                        size="small"
                        onClick={() => setTestimonials((rows) => rows.filter((_, i) => i !== index))}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </div>
                    <div className="store-editor__row">
                      <TextField
                        label="Name"
                        value={row.name}
                        onChange={(e) =>
                          setTestimonials((rows) =>
                            rows.map((item, i) => (i === index ? { ...item, name: e.target.value } : item))
                          )
                        }
                        fullWidth
                        placeholder="Sohail Mushtaq"
                      />
                      <TextField
                        label="Stars"
                        type="number"
                        inputProps={{ min: 1, max: 5 }}
                        value={row.rating}
                        onChange={(e) =>
                          setTestimonials((rows) =>
                            rows.map((item, i) =>
                              i === index ? { ...item, rating: Number(e.target.value) } : item
                            )
                          )
                        }
                        fullWidth
                      />
                    </div>
                    <TextField
                      label="Review"
                      value={row.quote}
                      onChange={(e) =>
                        setTestimonials((rows) =>
                          rows.map((item, i) => (i === index ? { ...item, quote: e.target.value } : item))
                        )
                      }
                      fullWidth
                      multiline
                      minRows={3}
                    />
                  </div>
                ))}
              </section>
            }
          />
        ) : (
        <>
        <section className="store-section">
          <div className="store-section__head">
            <div>
              <h2>Certifications</h2>
              <p>Labels like Gluten Free, Vegan, Non GMO — each with an icon.</p>
            </div>
            <Button
              startIcon={<AddIcon />}
              onClick={() =>
                setCertifications((rows) => [...rows, emptyTrustChip()])
              }
            >
              Add certification
            </Button>
          </div>
          {certifications.map((row, index) => (
            <div key={`cert-${index}`} className="store-subcard">
              <div className="store-subcard__top">
                <strong>Certification {index + 1}</strong>
                <IconButton
                  size="small"
                  onClick={() =>
                    setCertifications((rows) =>
                      rows.filter((_, i) => i !== index)
                    )
                  }
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </div>
              <TextField
                label="Label"
                value={row.label}
                onChange={(e) =>
                  setCertifications((rows) =>
                    rows.map((r, i) =>
                      i === index ? { ...r, label: e.target.value } : r
                    )
                  )
                }
                fullWidth
                placeholder="Gluten Free"
              />
              <StoreImageField
                label="Icon"
                value={row.iconUrl}
                onChange={(url) =>
                  setCertifications((rows) =>
                    rows.map((r, i) =>
                      i === index ? { ...r, iconUrl: url } : r
                    )
                  )
                }
                folder="store"
                helperText="Square icon / badge image for this certification"
              />
            </div>
          ))}
          <TextField
            label="Base SKU (fallback)"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            fullWidth
            sx={{ mt: 2 }}
          />
        </section>

        <section className="store-section">
          <div className="store-section__head">
            <div>
              <h2>Ingredients</h2>
              <p>Herbal extracts with scientific names — as on the Gallzen page.</p>
            </div>
            <Button startIcon={<AddIcon />} onClick={() => setIngredients((rows) => [...rows, emptyIngredient()])}>
              Add ingredient
            </Button>
          </div>
          {ingredients.map((row, index) => (
            <div key={`ing-${index}`} className="store-subcard">
              <div className="store-subcard__top">
                <strong>Ingredient {index + 1}</strong>
                <IconButton size="small" onClick={() => setIngredients((rows) => rows.filter((_, i) => i !== index))}>
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </div>
              <div className="store-editor__row">
                <TextField label="Name" value={row.name} onChange={(e) => setIngredients((rows) => rows.map((r, i) => (i === index ? { ...r, name: e.target.value } : r)))} fullWidth placeholder="Ajwain Extract" />
                <TextField label="Scientific name" value={row.scientificName} onChange={(e) => setIngredients((rows) => rows.map((r, i) => (i === index ? { ...r, scientificName: e.target.value } : r)))} fullWidth placeholder="Trachyspermum ammi" />
              </div>
              <TextField label="Description" value={row.description} onChange={(e) => setIngredients((rows) => rows.map((r, i) => (i === index ? { ...r, description: e.target.value } : r)))} fullWidth multiline minRows={2} />
              <StoreImageField
                label="Ingredient image"
                value={row.imageUrl}
                onChange={(url) =>
                  setIngredients((rows) =>
                    rows.map((r, i) => (i === index ? { ...r, imageUrl: url } : r))
                  )
                }
              />
            </div>
          ))}
        </section>

        <section className="store-section">
          <div className="store-section__head">
            <div>
              <h2>Benefits</h2>
              <p>Outcome bullets (skin clarity, digestion, etc.).</p>
            </div>
            <Button startIcon={<AddIcon />} onClick={() => setBenefits((rows) => [...rows, emptyBenefit()])}>
              Add benefit
            </Button>
          </div>
          {benefits.map((row, index) => (
            <div key={`ben-${index}`} className="store-subcard">
              <div className="store-subcard__top">
                <strong>Benefit {index + 1}</strong>
                <IconButton size="small" onClick={() => setBenefits((rows) => rows.filter((_, i) => i !== index))}>
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </div>
              <TextField label="Title" value={row.title} onChange={(e) => setBenefits((rows) => rows.map((r, i) => (i === index ? { ...r, title: e.target.value } : r)))} fullWidth />
              <TextField label="Description" value={row.description} onChange={(e) => setBenefits((rows) => rows.map((r, i) => (i === index ? { ...r, description: e.target.value } : r)))} fullWidth />
              <StoreImageField
                label="Icon / image"
                value={row.iconUrl}
                onChange={(url) =>
                  setBenefits((rows) =>
                    rows.map((r, i) => (i === index ? { ...r, iconUrl: url } : r))
                  )
                }
              />
            </div>
          ))}
        </section>

        <section className="store-section">
          <div className="store-section__head">
            <div>
              <h2>How to use</h2>
              <p>Simple daily steps.</p>
            </div>
            <Button startIcon={<AddIcon />} onClick={() => setHowToUse((rows) => [...rows, emptyHowTo(rows.length + 1)])}>
              Add step
            </Button>
          </div>
          {howToUse.map((row, index) => (
            <div key={`how-${index}`} className="store-subcard">
              <div className="store-subcard__top">
                <strong>Step {index + 1}</strong>
                <IconButton size="small" onClick={() => setHowToUse((rows) => rows.filter((_, i) => i !== index))}>
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </div>
              <TextField label="Title" value={row.title} onChange={(e) => setHowToUse((rows) => rows.map((r, i) => (i === index ? { ...r, title: e.target.value, step: index + 1 } : r)))} fullWidth placeholder="Take one capsule twice every day." />
              <TextField label="Extra detail" value={row.description} onChange={(e) => setHowToUse((rows) => rows.map((r, i) => (i === index ? { ...r, description: e.target.value } : r)))} fullWidth />
            </div>
          ))}
        </section>

        <section className="store-section">
          <div className="store-section__head">
            <div>
              <h2>FAQs</h2>
            </div>
            <Button startIcon={<AddIcon />} onClick={() => setFaqs((rows) => [...rows, emptyFaq()])}>
              Add FAQ
            </Button>
          </div>
          {faqs.map((row, index) => (
            <div key={`faq-${index}`} className="store-subcard">
              <div className="store-subcard__top">
                <strong>FAQ {index + 1}</strong>
                <IconButton size="small" onClick={() => setFaqs((rows) => rows.filter((_, i) => i !== index))}>
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </div>
              <TextField label="Question" value={row.question} onChange={(e) => setFaqs((rows) => rows.map((r, i) => (i === index ? { ...r, question: e.target.value } : r)))} fullWidth />
              <TextField label="Answer" value={row.answer} onChange={(e) => setFaqs((rows) => rows.map((r, i) => (i === index ? { ...r, answer: e.target.value } : r)))} fullWidth multiline minRows={2} />
            </div>
          ))}
        </section>

        <section className="store-section">
          <div className="store-section__head">
            <div>
              <h2>Testimonials</h2>
            </div>
            <Button startIcon={<AddIcon />} onClick={() => setTestimonials((rows) => [...rows, emptyTestimonial()])}>
              Add review
            </Button>
          </div>
          {testimonials.map((row, index) => (
            <div key={`rev-${index}`} className="store-subcard">
              <div className="store-subcard__top">
                <strong>Review {index + 1}</strong>
                <IconButton size="small" onClick={() => setTestimonials((rows) => rows.filter((_, i) => i !== index))}>
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </div>
              <div className="store-editor__row">
                <TextField label="Name" value={row.name} onChange={(e) => setTestimonials((rows) => rows.map((r, i) => (i === index ? { ...r, name: e.target.value } : r)))} fullWidth />
                <TextField label="Age" type="number" value={row.age} onChange={(e) => setTestimonials((rows) => rows.map((r, i) => (i === index ? { ...r, age: e.target.value === "" ? "" : Number(e.target.value) } : r)))} fullWidth />
                <TextField label="Stars" type="number" inputProps={{ min: 1, max: 5 }} value={row.rating} onChange={(e) => setTestimonials((rows) => rows.map((r, i) => (i === index ? { ...r, rating: Number(e.target.value) } : r)))} fullWidth />
              </div>
              <TextField label="Quote" value={row.quote} onChange={(e) => setTestimonials((rows) => rows.map((r, i) => (i === index ? { ...r, quote: e.target.value } : r)))} fullWidth multiline minRows={2} />
              <StoreImageField
                label="Reviewer photo"
                value={row.imageUrl}
                onChange={(url) =>
                  setTestimonials((rows) =>
                    rows.map((r, i) => (i === index ? { ...r, imageUrl: url } : r))
                  )
                }
              />
            </div>
          ))}
        </section>
        </>
        )}

        {isSupplement ? (
          <section className="store-section">
            <h2>Publishing</h2>
            <div className="store-editor__row">
              <TextField select label="Shop section" value={category} onChange={(e) => setCategory(e.target.value)} fullWidth>
                {categoryOptions.map((opt) => (
                  <MenuItem key={opt.key} value={opt.key}>
                    {opt.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} fullWidth>
                <MenuItem value="published">Published</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="draft">Draft</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </TextField>
              <TextField label="Currency" value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} fullWidth />
            </div>
            <label className="store-check">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
              Featured on Store home
            </label>
          </section>
        ) : null}

        {isSupplement ? null : (
          <DynamicProductFields fields={customFields} onChange={setCustomFields} />
        )}
      </div>
    </PageShell>
  );
}
