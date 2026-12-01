import { baseApi } from "../baseApi";
import { unwrapData } from "../shared/types";

type AssessmentResultsData = {
  results: any[];
  count: number;
  pagination?: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
};

export const assessmentResultApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAllAssessmentResults: build.query<
      AssessmentResultsData,
      Record<string, unknown>
    >({
      query: (body) => ({
        url: "/assessment-results/get-All",
        method: "POST",
        data: body,
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<AssessmentResultsData>(response);
        return {
          results: data?.results || [],
          count: data?.count ?? 0,
          pagination: data?.pagination,
        };
      },
      providesTags: [{ type: "AssessmentResult", id: "LIST" }],
    }),

    getUserAssessmentResults: build.query<
      AssessmentResultsData,
      { userId: string; page?: number; page_size?: number }
    >({
      query: ({ userId, page = 1, page_size = 20 }) => ({
        url: `/users/${userId}/assessment-results`,
        method: "GET",
        params: { page, page_size },
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<AssessmentResultsData>(response);
        return {
          results: data?.results || [],
          count: data?.count ?? 0,
          pagination: data?.pagination,
        };
      },
      providesTags: (_r, _e, { userId }) => [
        { type: "AssessmentResult", id: userId },
        { type: "AssessmentResult", id: "LIST" },
      ],
    }),

    getUserAssessmentDossier: build.query<any, string>({
      query: (userId) => ({
        url: `/users/${userId}/assessment-dossier`,
        method: "GET",
      }),
      transformResponse: (response: unknown) =>
        unwrapData<{ dossier: any }>(response)?.dossier,
      providesTags: (_r, _e, userId) => [
        { type: "AssessmentResult", id: `dossier-${userId}` },
        { type: "AssessmentResult", id: "LIST" },
      ],
    }),

    getAssessmentResult: build.query<any, string>({
      query: (id) => ({ url: `/assessment-results/${id}`, method: "GET" }),
      transformResponse: (response: unknown) =>
        unwrapData<{ result: any }>(response)?.result,
      providesTags: (_r, _e, id) => [{ type: "AssessmentResult", id }],
    }),
  }),
});

export const {
  useGetAllAssessmentResultsQuery,
  useGetUserAssessmentResultsQuery,
  useGetUserAssessmentDossierQuery,
  useGetAssessmentResultQuery,
} = assessmentResultApi;
