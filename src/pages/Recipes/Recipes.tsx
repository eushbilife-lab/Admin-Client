import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Chip, Pagination } from "@mui/material";
import PageShell from "@core/templates/PageShell";
import StatusChip from "@core/templates/PageShell/StatusChip";
import GridSkeleton from "@core/templates/GridSkeleton";
import { useAppDispatch, useAppSelector } from "redux/hooks";
import {
  useGetAllRecipesQuery,
  useRemoveRecipeMutation,
} from "redux/api";
import { recipeActions } from "redux/slices/recipe";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import Can from "@core/api-components/Can";
import ToasterService from "utils/toaster.util";
import { difficultyLabel, displayCookTime, methodLabel } from "./recipeOptions";
import "./Recipes.css";

const STATUS_TONE: Record<string, "ok" | "warn" | "info"> = {
  published: "ok",
  active: "ok",
  draft: "warn",
  scheduled: "info",
  inactive: "warn",
};

const MEALS = [
  { id: "all", label: "All meals" },
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
  { id: "snack", label: "Snack" },
] as const;

const mealLabel = (value?: string) =>
  MEALS.find((meal) => meal.id === value)?.label || "Any meal";

export default function Recipes() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { refresh, filters } = useAppSelector((state) => state.recipe);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | string>("all");
  const [meal, setMeal] = useState<(typeof MEALS)[number]["id"]>("all");

  const payload = useMemo(() => {
    const body: Record<string, unknown> = {
      page: filters.page || 1,
      page_size: filters.page_size || 24,
      isDelete: false,
    };
    if (status !== "all") body.status = status;
    if (meal !== "all") body.mealType = meal;
    if (query.trim()) body.name = query.trim();
    return body;
  }, [filters.page, filters.page_size, status, meal, query]);

  const { data, isFetching, isLoading, refetch } =
    useGetAllRecipesQuery(payload);
  const [removeRecipe] = useRemoveRecipeMutation();

  useEffect(() => {
    if (refresh > 0) void refetch();
  }, [refresh, refetch]);

  useEffect(() => {
    return () => {
      dispatch(recipeActions.resetPage());
    };
  }, [dispatch]);

  const items = data?.recipes || [];
  const count = data?.count ?? 0;
  const loading = isLoading || (isFetching && items.length === 0);
  const filtering = Boolean(query.trim()) || status !== "all" || meal !== "all";

  return (
    <PageShell
      kicker="Foods"
      title="Recipes"
      subtitle="Cover, gallery, diet, difficulty, cooking method, time, calories, and ingredients. Members see recipes for their profile diet."
      actions={
        <Can module="recipes" action="create">
        <Button variant="contained" onClick={() => navigate("/recipes/new")}>
          New recipe
        </Button>
        </Can>
      }
    >
      <div className="recipes-toolbar">
        <input
          className="recipes-search"
          type="search"
          placeholder="Search recipes…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            dispatch(recipeActions.setPage(1));
          }}
          aria-label="Search recipes"
        />
        <div className="recipes-filters" role="group" aria-label="Status filter">
          {(["all", "published", "draft", "scheduled"] as const).map((key) => (
            <button
              key={key}
              type="button"
              className={`recipes-filters__btn${status === key ? " is-active" : ""}`}
              onClick={() => {
                setStatus(key);
                dispatch(recipeActions.setPage(1));
              }}
            >
              {key === "all" ? "All" : key}
            </button>
          ))}
        </div>
        <div className="recipes-filters" role="group" aria-label="Meal filter">
          {MEALS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`recipes-filters__btn${meal === item.id ? " is-active" : ""}`}
              onClick={() => {
                setMeal(item.id);
                dispatch(recipeActions.setPage(1));
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        <span className="recipes-count">
          {count} {count === 1 ? "recipe" : "recipes"}
        </span>
      </div>

      {loading && items.length === 0 ? (
        <GridSkeleton cards={8} columns="repeat(auto-fill, minmax(240px, 1fr))" />
      ) : items.length === 0 ? (
        <div className="recipes-empty">
          <h2>{filtering ? "No recipes match" : "No recipes yet"}</h2>
          <p>
            {filtering
              ? "Try another meal, status, or search."
              : "Add a recipe and tag the diets it suits (vegan, keto, Mediterranean…)."}
          </p>
          {filtering ? null : (
            <Can module="recipes" action="create">
            <Button variant="contained" onClick={() => navigate("/recipes/new")}>
              New recipe
            </Button>
            </Can>
          )}
        </div>
      ) : (
        <div
          className="recipes-grid"
          style={{
            position: "relative",
            opacity: isFetching ? 0.72 : 1,
            transition: "opacity 160ms ease",
          }}
        >
          {items.map((recipe: any) => {
            const cover = recipe.imageUrl || recipe.thumbnailUrl || "";
            const methods = (recipe.methods || []) as string[];
            return (
            <article key={recipe._id} className="recipe-card">
              <button
                type="button"
                className="recipe-card__media"
                onClick={() => navigate(`/recipes/${recipe._id}`)}
              >
                {cover ? (
                  <img
                    src={cover}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <span>No photo</span>
                )}
              </button>
              <div className="recipe-card__body">
              <header className="recipe-card__head">
                <h2>{recipe.name}</h2>
                <StatusChip
                  label={recipe.status || "draft"}
                  tone={STATUS_TONE[recipe.status] || "info"}
                />
              </header>
              <p className="recipe-card__macros">
                {recipe.nutrition?.calories ?? recipe.calories ?? 0}{" "}
                {recipe.nutrition?.caloriesUnit || "kcal"} · P{" "}
                {recipe.nutrition?.protein ?? recipe.protein ?? 0}g · C{" "}
                {recipe.nutrition?.carbs ?? recipe.carbs ?? 0}g · F{" "}
                {recipe.nutrition?.fat ?? recipe.fat ?? 0}g
              </p>
              <p className="recipe-card__meta">
                {mealLabel(recipe.mealType)} · {recipe.servings || 1} servings ·{" "}
                {displayCookTime(recipe)} · {difficultyLabel(recipe.difficulty)}
              </p>
              <div className="chip-row">
                {methods.slice(0, 2).map((method) => (
                  <Chip key={method} size="small" label={methodLabel(method)} />
                ))}
                {methods.length > 2 ? (
                  <Chip size="small" label={`+${methods.length - 2}`} />
                ) : null}
                {(recipe.diets || []).map((diet: any) => (
                  <Chip
                    key={diet.value || diet._id}
                    size="small"
                    label={diet.label || diet.name}
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </div>
              <div className="recipe-card__actions">
                <Can module="recipes" action="edit">
                <button
                  type="button"
                  className="recipe-card__open"
                  onClick={() => navigate(`/recipes/${recipe._id}`)}
                >
                  Edit
                </button>
                </Can>
                <ConfirmDeleteButton
                  title="Delete recipe"
                  message={`Delete “${recipe.name}”? This cannot be undone.`}
                  onConfirm={async () => {
                    try {
                      await removeRecipe(recipe._id).unwrap();
                    } catch (error: any) {
                      ToasterService.showError(
                        error?.data?.message ||
                          error?.message ||
                          "Delete failed"
                      );
                    }
                  }}
                />
              </div>
              </div>
            </article>
            );
          })}
        </div>
      )}

      {count > (filters.page_size || 24) ? (
        <div className="pagination-list-bottom" style={{ marginTop: 16 }}>
          <Pagination
            page={filters.page || 1}
            count={Math.ceil(count / (filters.page_size || 24)) || 1}
            onChange={(_e, page) => dispatch(recipeActions.setPage(page))}
            color="primary"
          />
        </div>
      ) : null}
    </PageShell>
  );
}
