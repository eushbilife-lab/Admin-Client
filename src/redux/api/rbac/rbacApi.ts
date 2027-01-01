import { baseApi } from "../baseApi";
import { unwrapData } from "../shared/types";

export type RoleData = {
  id: string;
  _id: string;
  name: string;
  slug: string;
  type: "system" | "custom";
  description: string;
  permissionCodes: string[];
  isActive: boolean;
  usersCount: number;
};

export type PermissionModule = {
  code: string;
  name: string;
  description: string;
  permissions: Array<{ code: string; name: string; description: string }>;
};

export const rbacApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getRoleStats: build.query<
      { totalRoles: number; customRoles: number; adminUsers: number; totalPermissions: number },
      void
    >({
      query: () => ({ url: "/rbac/stats", method: "GET" }),
      transformResponse: (response: unknown) =>
        unwrapData<{ stats: any }>(response)?.stats,
      providesTags: ["Role"],
    }),
    getPermissionCatalog: build.query<{ modules: PermissionModule[]; count: number }, void>({
      query: () => ({ url: "/rbac/catalog", method: "GET" }),
      transformResponse: (response: unknown) => unwrapData(response),
      providesTags: ["Role"],
    }),
    getPermissionsMatrix: build.query<
      { modules: PermissionModule[]; roles: RoleData[] },
      void
    >({
      query: () => ({ url: "/rbac/matrix", method: "GET" }),
      transformResponse: (response: unknown) => unwrapData(response),
      providesTags: ["Role"],
    }),
    getRbacRoles: build.query<{ roles: RoleData[]; count: number }, Record<string, unknown> | void>({
      query: (params) => ({ url: "/rbac", method: "GET", params: params || {} }),
      transformResponse: (response: unknown) => unwrapData(response),
      providesTags: ["Role"],
    }),
    createRbacRole: build.mutation<RoleData, Record<string, unknown>>({
      query: (data) => ({ url: "/rbac", method: "POST", data }),
      transformResponse: (response: unknown) =>
        unwrapData<{ role: RoleData }>(response)?.role,
      invalidatesTags: ["Role"],
    }),
    updateRbacRole: build.mutation<RoleData, { id: string; data: Record<string, unknown> }>({
      query: ({ id, data }) => ({ url: `/rbac/${id}`, method: "PUT", data }),
      transformResponse: (response: unknown) =>
        unwrapData<{ role: RoleData }>(response)?.role,
      invalidatesTags: ["Role"],
    }),
    setRbacRoleStatus: build.mutation<RoleData, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({
        url: `/rbac/${id}/status`,
        method: "PATCH",
        data: { isActive },
      }),
      transformResponse: (response: unknown) =>
        unwrapData<{ role: RoleData }>(response)?.role,
      invalidatesTags: ["Role"],
    }),
    deleteRbacRole: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `/rbac/${id}`, method: "DELETE" }),
      transformResponse: (response: unknown) => unwrapData(response),
      invalidatesTags: ["Role"],
    }),
  }),
});

export const {
  useGetRoleStatsQuery,
  useGetPermissionCatalogQuery,
  useGetPermissionsMatrixQuery,
  useGetRbacRolesQuery,
  useCreateRbacRoleMutation,
  useUpdateRbacRoleMutation,
  useSetRbacRoleStatusMutation,
  useDeleteRbacRoleMutation,
} = rbacApi;
