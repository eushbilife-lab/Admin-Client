import { baseApi } from "../baseApi";
import { unwrapData } from "../shared/types";

export type ExerciseIntakeRow = {
  _id: string;
  name: string;
  description: string;
  calories: number;
  caloriesUnit: "kcal";
  time: number;
  timeUnit: "min" | "hr";
  activityLevel: string;
  activityLevelName: string;
  audience?: "men" | "women" | "both" | "";
  equipment?: "free" | "dumbbell" | "resistance-band" | "";
  place?: "home" | "gym" | "office" | "";
  forAllLevels?: boolean;
};

type ListData = {
  exercises?: ExerciseIntakeRow[];
  count?: number;
};

export const exerciseIntakeApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAllExerciseIntake: build.query<
      { exercises: ExerciseIntakeRow[]; count: number },
      Record<string, unknown> | void
    >({
      query: (filters = {}) => ({
        url: "/exercise-intake/get-All",
        method: "POST",
        data: {
          page: filters?.page || 1,
          page_size: filters?.page_size || 20,
          ...(filters?.name ? { name: filters.name } : {}),
          ...(filters?.audience ? { audience: filters.audience } : {}),
          ...(filters?.equipment ? { equipment: filters.equipment } : {}),
          ...(filters?.place ? { place: filters.place } : {}),
        },
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<ListData>(response);
        return {
          exercises: data?.exercises || [],
          count: data?.count ?? 0,
        };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.exercises.map((row) => ({
                type: "ExerciseIntake" as const,
                id: row._id,
              })),
              { type: "ExerciseIntake", id: "LIST" },
            ]
          : [{ type: "ExerciseIntake", id: "LIST" }],
    }),

    getExerciseIntake: build.query<ExerciseIntakeRow, string>({
      query: (id) => ({
        url: `/exercise-intake/${id}`,
        method: "GET",
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<{ exercise?: ExerciseIntakeRow }>(response);
        if (!data?.exercise) throw new Error("Exercise not found");
        return data.exercise;
      },
      providesTags: (_result, _error, id) => [{ type: "ExerciseIntake", id }],
    }),

    createExerciseIntake: build.mutation<unknown, Record<string, unknown>>({
      query: (data) => ({
        url: "/exercise-intake/create",
        method: "POST",
        data,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: [{ type: "ExerciseIntake", id: "LIST" }],
    }),

    updateExerciseIntake: build.mutation<
      unknown,
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/exercise-intake/${id}`,
        method: "PATCH",
        data,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "ExerciseIntake", id },
        { type: "ExerciseIntake", id: "LIST" },
      ],
    }),

    removeExerciseIntake: build.mutation<unknown, string>({
      query: (id) => ({
        url: `/exercise-intake/${id}`,
        method: "DELETE",
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: (_result, _error, id) => [
        { type: "ExerciseIntake", id },
        { type: "ExerciseIntake", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetAllExerciseIntakeQuery,
  useGetExerciseIntakeQuery,
  useCreateExerciseIntakeMutation,
  useUpdateExerciseIntakeMutation,
  useRemoveExerciseIntakeMutation,
} = exerciseIntakeApi;
