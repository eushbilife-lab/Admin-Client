import { baseApi } from "../baseApi";
import { unwrapData } from "../shared/types";

type Review = {
  _id: string;
  kind: "simple" | "beforeAfter";
  stars: number;
  quote: string;
  name: string;
  beforeImage: string;
  afterImage: string;
  status: string;
  sortOrder: number;
};

export const appReviewApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAllAppReviews: build.query<{ reviews: Review[] }, Record<string, unknown> | void>({
      query: (body = {}) => ({
        url: "/app-reviews/get-All",
        method: "POST",
        data: body,
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<{ reviews?: Review[] }>(response);
        return { reviews: data?.reviews || [] };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.reviews.map((review) => ({ type: "AppReview" as const, id: review._id })),
              { type: "AppReview" as const, id: "LIST" },
            ]
          : [{ type: "AppReview" as const, id: "LIST" }],
    }),

    createAppReview: build.mutation<{ review: Review }, Record<string, unknown>>({
      query: (data) => ({
        url: "/app-reviews/create",
        method: "POST",
        data,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: [{ type: "AppReview", id: "LIST" }],
    }),

    updateAppReview: build.mutation<
      { review: Review },
      { id: string; body: Record<string, unknown> }
    >({
      query: ({ id, body }) => ({
        url: `/app-reviews/${id}`,
        method: "PATCH",
        data: body,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: [{ type: "AppReview", id: "LIST" }],
    }),

    deleteAppReview: build.mutation<{ review: Review }, string>({
      query: (id) => ({
        url: `/app-reviews/${id}`,
        method: "DELETE",
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: [{ type: "AppReview", id: "LIST" }],
    }),
  }),
});
