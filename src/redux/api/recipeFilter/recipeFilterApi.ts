import { baseApi } from "../baseApi";
import { unwrapData } from "../shared/types";

export type RecipeFilterRow = {
  _id: string;
  section: string;
  name: string;
  key: string;
  imageUrl: string;
  sortOrder: number;
  status: string;
};

export const recipeFilterApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getRecipeFilters: build.query<{ filters: RecipeFilterRow[]; count: number }, { section?: string } | void>({
      query: (body) => ({
        url: "/recipe-filters/get-All",
        method: "POST",
        data: body || {},
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<{ filters?: RecipeFilterRow[]; count?: number }>(response);
        return { filters: data?.filters || [], count: data?.count ?? 0 };
      },
      providesTags: [{ type: "RecipeFilter", id: "LIST" }],
    }),
    createRecipeFilter: build.mutation<unknown, Record<string, unknown>>({
      query: (data) => ({ url: "/recipe-filters/create", method: "POST", data }),
      invalidatesTags: [{ type: "RecipeFilter", id: "LIST" }],
    }),
    updateRecipeFilter: build.mutation<unknown, { id: string; data: Record<string, unknown> }>({
      query: ({ id, data }) => ({ url: `/recipe-filters/${id}`, method: "PATCH", data }),
      invalidatesTags: [{ type: "RecipeFilter", id: "LIST" }],
    }),
    removeRecipeFilter: build.mutation<unknown, string>({
      query: (id) => ({ url: `/recipe-filters/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "RecipeFilter", id: "LIST" }],
    }),
  }),
});

export const {
  useGetRecipeFiltersQuery,
  useCreateRecipeFilterMutation,
  useUpdateRecipeFilterMutation,
  useRemoveRecipeFilterMutation,
} = recipeFilterApi;
