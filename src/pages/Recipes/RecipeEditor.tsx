import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Button,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PageShell from "@core/templates/PageShell";
import CircleLoader from "@core/basic-components/CircleLoader";
import SelectDiet from "@core/api-components/SelectDiet";
import StoreImageField from "pages/Store/StoreImageField";
import { useAppDispatch, useAppSelector } from "redux/hooks";
import recipeService from "services/recipe.service";
import { recipeActions } from "redux/slices/recipe";
import { optionId, optionLabel } from "utils/selectOption.util";
import ToasterService from "utils/toaster.util";
import {
  asMinutes,
  CALORIE_UNITS,
  COOK_TIMES,
  COOKING_METHODS,
  cookMinutesOf,
  cookTimeFromMinutes,
  DIFFICULTIES,
  TIME_UNITS,
} from "./recipeOptions";
import "./Recipes.css";

type IngredientRow = {
  name: string;
  quantity: string;
  unit: string;
  note: string;
};

const emptyIngredient = (): IngredientRow => ({
  name: "",
  quantity: "",
  unit: "",
  note: "",
});

const TAG_OPTIONS = [
  "high-protein",
  "meal-prep",
  "gluten-free",
  "dairy-free",
  "quick",
  "family",
  "low-carb",
];

export default function RecipeEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { recipe, loading } = useAppSelector((state) => state.recipe);
  const isNew = !id || id === "new";

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("draft");
  const [servings, setServings] = useState(2);
  const [prepTime, setPrepTime] = useState(10);
  const [prepTimeUnit, setPrepTimeUnit] = useState("min");
  const [cookTime, setCookTime] = useState("15-30");
  const [difficulty, setDifficulty] = useState("easy");
  const [methods, setMethods] = useState<string[]>([]);
  const [mealType, setMealType] = useState("any");
  const [fastingRecipe, setFastingRecipe] = useState(false);
  const [coverUrl, setCoverUrl] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [calories, setCalories] = useState(0);
  const [calorieUnit, setCalorieUnit] = useState("kcal");
  const [protein, setProtein] = useState(0);
  const [carbs, setCarbs] = useState(0);
  const [fat, setFat] = useState(0);
  const [fiber, setFiber] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [diets, setDiets] = useState<any[]>([]);
  const [ingredients, setIngredients] = useState<IngredientRow[]>([
    emptyIngredient(),
  ]);
  const [stepsText, setStepsText] = useState("");
  const [tipsText, setTipsText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isNew && id) recipeService.get(id, dispatch);
    return () => {
      dispatch(recipeActions.setRecipe(null));
    };
  }, [dispatch, id, isNew]);

  useEffect(() => {
    if (isNew || !recipe?._id || String(recipe._id) !== String(id)) return;
    setName(recipe.name || "");
    setDescription(recipe.description || "");
    setStatus(recipe.status || "draft");
    setServings(recipe.servings || 1);
    setPrepTime(recipe.prepTime ?? recipe.prepMinutes ?? 0);
    setPrepTimeUnit(recipe.prepTimeUnit || "min");
    setCookTime(
      COOK_TIMES.some((row) => row.id === recipe.cookTime)
        ? recipe.cookTime
        : cookTimeFromMinutes(Number(recipe.cookMinutes) || 0)
    );
    setDifficulty(
      recipe.difficulty === "medium"
        ? "normal"
        : recipe.difficulty === "hard"
          ? "advanced"
          : recipe.difficulty || "easy"
    );
    setMethods(Array.isArray(recipe.methods) ? recipe.methods : []);
    setMealType(recipe.mealType || "any");
    setFastingRecipe(Boolean(recipe.recipe));
    setCoverUrl(recipe.imageUrl || recipe.thumbnailUrl || "");
    setImages(Array.isArray(recipe.images) ? recipe.images.filter(Boolean) : []);
    setCalories(recipe.nutrition?.calories ?? recipe.calories ?? 0);
    setCalorieUnit(recipe.nutrition?.caloriesUnit || "kcal");
    setProtein(recipe.nutrition?.protein ?? recipe.protein ?? 0);
    setCarbs(recipe.nutrition?.carbs ?? recipe.carbs ?? 0);
    setFat(recipe.nutrition?.fat ?? recipe.fat ?? 0);
    setFiber(recipe.nutrition?.fiber ?? 0);
    setTags(recipe.tags || []);
    setDiets(
      (recipe.diets || []).map((d: any) => ({
        value: d.value || d._id,
        label: d.label || d.name,
      }))
    );
    setIngredients(
      (recipe.ingredients || []).length
        ? recipe.ingredients.map((row: any) => ({
            name: row.name || "",
            quantity:
              row.quantity == null || row.quantity === ""
                ? ""
                : String(row.quantity),
            unit: row.unit || "",
            note: row.note || "",
          }))
        : [emptyIngredient()]
    );
    setStepsText((recipe.steps || []).join("\n"));
    setTipsText((recipe.tips || []).join("\n"));
  }, [recipe, isNew]);

  const setNumber =
    (set: (value: number) => void, min = 0) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const raw = event.target.value;
      if (raw === "") {
        set(min);
        return;
      }
      const next = Number(raw);
      if (Number.isFinite(next)) set(Math.max(min, next));
    };

  const toggleMethod = (id: string) => {
    setMethods((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const updateIngredient = (
    index: number,
    field: keyof IngredientRow,
    value: string
  ) => {
    setIngredients((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  };

  const buildPayload = () => {
    const dietIDs = (diets || [])
      .map((d) => optionId(d) || d?.value)
      .filter(Boolean);
    return {
      name: name.trim(),
      description: description.trim(),
      status,
      servings,
      prepTime: Number(prepTime) || 0,
      prepTimeUnit,
      cookTime,
      cookTimeUnit: "min",
      prepMinutes: asMinutes(prepTime, prepTimeUnit),
      cookMinutes: cookMinutesOf(cookTime),
      difficulty,
      methods,
      mealType,
      recipe: fastingRecipe,
      imageUrl: coverUrl.trim(),
      thumbnailUrl: coverUrl.trim(),
      images: images.map((url) => url.trim()).filter(Boolean),
      dietIDs,
      tags,
      ingredients: ingredients
        .filter((row) => row.name.trim())
        .map((row) => ({
          name: row.name.trim(),
          quantity:
            row.quantity === "" || !Number.isFinite(Number(row.quantity))
              ? null
              : Number(row.quantity),
          unit: row.unit.trim(),
          note: row.note.trim(),
        })),
      steps: stepsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      tips: tipsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      nutrition: {
        calories: Number(calories) || 0,
        caloriesUnit: calorieUnit,
        protein: Number(protein) || 0,
        carbs: Number(carbs) || 0,
        fat: Number(fat) || 0,
        fiber: Number(fiber) || 0,
      },
    };
  };

  const save = async () => {
    if (!name.trim()) {
      ToasterService.showError("Name is required");
      return;
    }
    if (!diets?.length) {
      ToasterService.showError("Select at least one diet");
      return;
    }
    const payload = buildPayload();
    if (!payload.ingredients.length) {
      ToasterService.showError("Add at least one ingredient");
      return;
    }
    if (!payload.steps.length) {
      ToasterService.showError("Add at least one recipe step");
      return;
    }

    setSaving(true);
    const [success] = isNew
      ? await recipeService.create(payload, dispatch)
      : await recipeService.update(id!, payload, dispatch);
    setSaving(false);
    if (success) {
      ToasterService.showSuccess(isNew ? "Recipe created" : "Recipe saved");
      navigate("/recipes");
    }
  };

  return (
    <PageShell
      kicker="Foods"
      title={isNew ? "New recipe" : recipe?.name || "Edit recipe"}
      subtitle="Cover and gallery, diet, difficulty, cooking method, time, calories, ingredients, and steps. Publish when the app should show it."
      actions={
        <>
          <Button variant="outlined" onClick={() => navigate("/recipes")}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={save}
            disabled={!name.trim() || saving}
          >
            {saving ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      {(loading || saving) && <CircleLoader />}
      <form
        className="recipe-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <section className="recipe-section">
          <h2>Recipe</h2>
        <TextField
          label="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          fullWidth
        />
        <TextField
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          fullWidth
          multiline
          minRows={2}
          placeholder="Short story for the member app"
        />
        </section>
        <section className="recipe-section">
          <h2>Photos</h2>
          <StoreImageField
            label="Cover image"
            value={coverUrl}
            onChange={setCoverUrl}
            folder="recipes"
            helperText="The main photo on the recipe card"
          />
          <StoreImageField
            label="More images"
            values={images}
            onChangeMany={(urls) => setImages(urls.slice(0, 12))}
            multiple
            folder="recipes"
            helperText="Extra photos. Up to 12. Five at a time."
          />
        </section>

        <section className="recipe-section">
          <h2>Details</h2>
        <div className="recipe-form__row recipe-form__row--3">
          <TextField
            select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            fullWidth
          >
            <MenuItem value="draft">Draft</MenuItem>
            <MenuItem value="published">Published</MenuItem>
            <MenuItem value="scheduled">Scheduled</MenuItem>
          </TextField>
          <TextField
            select
            label="Meal type"
            value={mealType}
            onChange={(e) => setMealType(e.target.value)}
            fullWidth
          >
            <MenuItem value="any">Any</MenuItem>
            <MenuItem value="breakfast">Breakfast</MenuItem>
            <MenuItem value="lunch">Lunch</MenuItem>
            <MenuItem value="dinner">Dinner</MenuItem>
            <MenuItem value="snack">Snack</MenuItem>
          </TextField>
          <TextField
            select
            label="Fasting recipe"
            value={fastingRecipe ? "yes" : "no"}
            onChange={(e) => setFastingRecipe(e.target.value === "yes")}
            fullWidth
          >
            <MenuItem value="no">No</MenuItem>
            <MenuItem value="yes">Yes</MenuItem>
          </TextField>
          <TextField
            select
            label="Cooking difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            fullWidth
          >
            {DIFFICULTIES.map((row) => (
              <MenuItem key={row.id} value={row.id}>
                {row.label}
              </MenuItem>
            ))}
          </TextField>
        </div>

        <fieldset className="recipe-form__tags">
          <legend>Cooking method</legend>
          <div className="chip-row">
            {COOKING_METHODS.map((method) => (
              <button
                key={method.id}
                type="button"
                className={`recipe-tag${methods.includes(method.id) ? " is-on" : ""}`}
                onClick={() => toggleMethod(method.id)}
              >
                {method.label}
              </button>
            ))}
          </div>
        </fieldset>
        </section>

        <section className="recipe-section">
          <h2>Time and diet</h2>
          <div className="recipe-form__row recipe-form__row--3">
            <TextField
              type="number"
              label="Servings"
              value={servings}
              onChange={setNumber(setServings, 1)}
              fullWidth
              inputProps={{ min: 1 }}
            />
            <div className="recipe-form__pair">
              <TextField
                type="number"
                label="Prep time"
                value={prepTime}
                onChange={setNumber(setPrepTime)}
                fullWidth
                inputProps={{ min: 0, step: "0.5" }}
              />
              <TextField
                select
                label="Unit"
                value={prepTimeUnit}
                onChange={(e) => setPrepTimeUnit(e.target.value)}
                fullWidth
              >
                {TIME_UNITS.map((unit) => (
                  <MenuItem key={unit.id} value={unit.id}>
                    {unit.label}
                  </MenuItem>
                ))}
              </TextField>
            </div>
            <TextField
              select
              label="Cooking time"
              value={cookTime}
              onChange={(e) => setCookTime(e.target.value)}
              fullWidth
            >
              {COOK_TIMES.map((row) => (
                <MenuItem key={row.id} value={row.id}>
                  {row.label}
                </MenuItem>
              ))}
            </TextField>
          </div>

        <SelectDiet
          label="Diet type"
          multiple
          value={diets}
          onChange={setDiets}
        />
        {diets?.length ? (
          <Typography variant="body2" color="text.secondary">
            Selected: {diets.map((d) => optionLabel(d, "")).join(", ")}
          </Typography>
        ) : null}
        </section>

        <section className="recipe-section">
          <h2>Nutrition per serving</h2>
          <div className="recipe-form__row">
            <div className="recipe-form__pair">
              <TextField
                type="number"
                label="Total calories"
                value={calories}
                onChange={setNumber(setCalories)}
                fullWidth
                inputProps={{ min: 0 }}
              />
              <TextField
                select
                label="Unit"
                value={calorieUnit}
                onChange={(e) => setCalorieUnit(e.target.value)}
                fullWidth
              >
                {CALORIE_UNITS.map((unit) => (
                  <MenuItem key={unit.id} value={unit.id}>
                    {unit.label}
                  </MenuItem>
                ))}
              </TextField>
            </div>
            <TextField
              type="number"
              label="Protein (g)"
              value={protein}
              onChange={setNumber(setProtein)}
              fullWidth
            />
            <TextField
              type="number"
              label="Carbs (g)"
              value={carbs}
              onChange={setNumber(setCarbs)}
              fullWidth
            />
            <TextField
              type="number"
              label="Fat (g)"
              value={fat}
              onChange={setNumber(setFat)}
              fullWidth
            />
          </div>
          <TextField
            type="number"
            label="Fiber (g)"
            value={fiber}
            onChange={setNumber(setFiber)}
            sx={{ maxWidth: 180 }}
          />
        </section>

        <section className="recipe-section">
        <fieldset className="recipe-form__tags">
          <legend>Tags</legend>
          <div className="chip-row">
            {TAG_OPTIONS.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`recipe-tag${tags.includes(tag) ? " is-on" : ""}`}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </fieldset>
        </section>

        <section className="recipe-section recipe-ingredients">
          <div className="recipe-section-head">
            <h2>Ingredients</h2>
            <Button
              type="button"
              size="small"
              onClick={() => setIngredients((prev) => [...prev, emptyIngredient()])}
            >
              Add line
            </Button>
          </div>
          {ingredients.map((row, index) => (
            <div className="recipe-ingredient-row" key={index}>
              <TextField
                label="Ingredient"
                value={row.name}
                onChange={(e) => updateIngredient(index, "name", e.target.value)}
                fullWidth
              />
              <TextField
                label="Qty"
                value={row.quantity}
                onChange={(e) =>
                  updateIngredient(index, "quantity", e.target.value)
                }
              />
              <TextField
                label="Unit"
                value={row.unit}
                onChange={(e) => updateIngredient(index, "unit", e.target.value)}
                placeholder="g, cup…"
              />
              <TextField
                label="Note"
                value={row.note}
                onChange={(e) => updateIngredient(index, "note", e.target.value)}
                fullWidth
              />
              <IconButton
                aria-label="Remove ingredient"
                onClick={() =>
                  setIngredients((prev) =>
                    prev.length === 1
                      ? [emptyIngredient()]
                      : prev.filter((_, i) => i !== index)
                  )
                }
              >
                <DeleteOutlineIcon />
              </IconButton>
            </div>
          ))}
        </section>

        <section className="recipe-section">
          <h2>Steps</h2>
        <TextField
          label="Steps (one per line)"
          value={stepsText}
          onChange={(e) => setStepsText(e.target.value)}
          fullWidth
          multiline
          minRows={5}
          placeholder={"1. Prep vegetables\n2. Cook base\n3. Finish and serve"}
        />
        <TextField
          label="Tips (one per line)"
          value={tipsText}
          onChange={(e) => setTipsText(e.target.value)}
          fullWidth
          multiline
          minRows={2}
          placeholder="Make ahead · Swap quinoa for rice"
        />
        </section>
      </form>
    </PageShell>
  );
}
