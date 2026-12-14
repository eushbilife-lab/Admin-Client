import { baseApi } from "../baseApi";
import { unwrapData } from "../shared/types";

export type FoodIntakeUnit = "g" | "mg" | "mcg" | "ml" | "kcal" | "IU" | "%";

export type FoodIntakeLine = {
  name: string;
  amount: number;
  unit: FoodIntakeUnit;
};

export type FoodIntakeRow = {
  _id: string;
  name: string;
  calories: number;
  amount?: number;
  unit: FoodIntakeUnit;
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  nutrients?: FoodIntakeLine[];
  vitamins?: FoodIntakeLine[];
  minerals?: FoodIntakeLine[];
};

type ListData = {
  foods?: FoodIntakeRow[];
  count?: number;
};

export const foodIntakeApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getFoodIntake: build.query<FoodIntakeRow, string>({
      query: (id) => ({
        url: `/food-intake/${id}`,
        method: "GET",
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<{ food?: FoodIntakeRow }>(response);
        if (!data?.food) throw new Error("Food not found");
        return data.food;
      },
      providesTags: (_result, _error, id) => [{ type: "FoodIntake", id }],
    }),

    getAllFoodIntake: build.query<
      { foods: FoodIntakeRow[]; count: number },
      Record<string, unknown> | void
    >({
      query: (filters = {}) => ({
        url: "/food-intake/get-All",
        method: "POST",
        data: {
          page: filters?.page || 1,
          page_size: filters?.page_size || 20,
          ...(filters?.name ? { name: filters.name } : {}),
          ...(filters?.mealType ? { mealType: filters.mealType } : {}),
        },
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<ListData>(response);
        return {
          foods: data?.foods || [],
          count: data?.count ?? 0,
        };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.foods.map((row) => ({
                type: "FoodIntake" as const,
                id: row._id,
              })),
              { type: "FoodIntake", id: "LIST" },
            ]
          : [{ type: "FoodIntake", id: "LIST" }],
    }),

    createFoodIntake: build.mutation<unknown, Record<string, unknown>>({
      query: (data) => ({
        url: "/food-intake/create",
        method: "POST",
        data,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: [{ type: "FoodIntake", id: "LIST" }],
    }),

    updateFoodIntake: build.mutation<
      unknown,
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/food-intake/${id}`,
        method: "PATCH",
        data,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "FoodIntake", id },
        { type: "FoodIntake", id: "LIST" },
      ],
    }),

    removeFoodIntake: build.mutation<unknown, string>({
      query: (id) => ({
        url: `/food-intake/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, id) => [
        { type: "FoodIntake", id },
        { type: "FoodIntake", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetFoodIntakeQuery,
  useGetAllFoodIntakeQuery,
  useCreateFoodIntakeMutation,
  useUpdateFoodIntakeMutation,
  useRemoveFoodIntakeMutation,
} = foodIntakeApi;
