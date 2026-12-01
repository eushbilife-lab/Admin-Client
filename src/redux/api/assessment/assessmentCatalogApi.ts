import { baseApi } from "../baseApi";
import { unwrapData } from "../shared/types";

type CatalogListData = {
  items?: any[];
  count?: number;
};

export const assessmentCatalogApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAllAssessmentCatalog: build.query<
      { items: any[]; count: number },
      Record<string, unknown> | void
    >({
      query: (body = {}) => ({
        url: "/assessment-catalog/get-All",
        method: "POST",
        data: { ...body, isDelete: false },
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<CatalogListData>(response);
        return {
          items: data?.items || [],
          count: data?.count ?? 0,
        };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.items.map(({ _id, id }: any) => ({
                type: "AssessmentCatalog" as const,
                id: _id || id,
              })),
              { type: "AssessmentCatalog", id: "LIST" },
            ]
          : [{ type: "AssessmentCatalog", id: "LIST" }],
    }),

    createAssessmentCatalog: build.mutation<any, Record<string, unknown>>({
      query: (data) => ({
        url: "/assessment-catalog/create",
        method: "POST",
        data,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: [{ type: "AssessmentCatalog", id: "LIST" }],
    }),

    updateAssessmentCatalog: build.mutation<
      any,
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/assessment-catalog/${id}`,
        method: "PATCH",
        data,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "AssessmentCatalog", id },
        { type: "AssessmentCatalog", id: "LIST" },
      ],
    }),

    removeAssessmentCatalog: build.mutation<unknown, string>({
      query: (id) => ({
        url: `/assessment-catalog/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, id) => [
        { type: "AssessmentCatalog", id },
        { type: "AssessmentCatalog", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetAllAssessmentCatalogQuery,
  useCreateAssessmentCatalogMutation,
  useUpdateAssessmentCatalogMutation,
  useRemoveAssessmentCatalogMutation,
} = assessmentCatalogApi;
