import { baseApi } from "../baseApi";
import { unwrapData } from "../shared/types";

type QuestionListData = {
  questions?: any[];
  count?: number;
};

export const assessmentQuestionApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAllAssessmentQuestions: build.query<
      { questions: any[]; count: number },
      Record<string, unknown> | void
    >({
      query: (body = {}) => ({
        url: "/assessment-questions/get-All",
        method: "POST",
        data: { ...body, isDelete: false },
      }),
      transformResponse: (response: unknown) => {
        const data = unwrapData<QuestionListData>(response);
        return {
          questions: data?.questions || [],
          count: data?.count ?? 0,
        };
      },
      providesTags: (result) =>
        result
          ? [
              ...result.questions.map(({ _id, id }: any) => ({
                type: "AssessmentQuestion" as const,
                id: _id || id,
              })),
              { type: "AssessmentQuestion", id: "LIST" },
            ]
          : [{ type: "AssessmentQuestion", id: "LIST" }],
    }),

    createAssessmentQuestion: build.mutation<any, Record<string, unknown>>({
      query: (data) => ({
        url: "/assessment-questions/create",
        method: "POST",
        data,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: [{ type: "AssessmentQuestion", id: "LIST" }],
    }),

    updateAssessmentQuestion: build.mutation<
      any,
      { id: string; data: Record<string, unknown> }
    >({
      query: ({ id, data }) => ({
        url: `/assessment-questions/${id}`,
        method: "PATCH",
        data,
      }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "AssessmentQuestion", id },
        { type: "AssessmentQuestion", id: "LIST" },
      ],
    }),

    removeAssessmentQuestion: build.mutation<unknown, string>({
      query: (id) => ({
        url: `/assessment-questions/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, id) => [
        { type: "AssessmentQuestion", id },
        { type: "AssessmentQuestion", id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetAllAssessmentQuestionsQuery,
  useCreateAssessmentQuestionMutation,
  useUpdateAssessmentQuestionMutation,
  useRemoveAssessmentQuestionMutation,
} = assessmentQuestionApi;
