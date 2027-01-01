import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@mui/material";
import PageShell from "@core/templates/PageShell";
import ConfirmDeleteButton from "@core/api-components/ConfirmDeleteButton";
import { useGetAllRolesQuery, useUpdateRoleMutation } from "redux/api";
import {
  useCreateRbacRoleMutation,
  useDeleteRbacRoleMutation,
  useGetPermissionCatalogQuery,
  useGetPermissionsMatrixQuery,
  useGetRbacRolesQuery,
  useGetRoleStatsQuery,
  useSetRbacRoleStatusMutation,
  useUpdateRbacRoleMutation,
  type PermissionModule,
  type RoleData,
} from "redux/api/rbac/rbacApi";
import { usePermissions } from "hooks/usePermissions";
import ToasterService from "utils/toaster.util";
import "./RolesPermissions.css";

type TabId = "roles" | "permissions" | "admins";
type SortId = "name" | "newest" | "oldest" | "users";

function tabFromSearch(value: string | null): TabId {
  if (value === "permissions" || value === "admins") return value;
  return "roles";
}

function downloadRoles(roles: RoleData[]) {
  const blob = new Blob([JSON.stringify(roles, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "eushbi-roles.json";
  link.click();
  URL.revokeObjectURL(url);
}

export default function RolesPermissions() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState<TabId>(() => tabFromSearch(searchParams.get("tab")));
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "system" | "custom">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [sort, setSort] = useState<SortId>("name");
  const [staffSearch, setStaffSearch] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RoleData | null>(null);

  const selectTab = (next: TabId) => {
    setTab(next);
    const params = new URLSearchParams(searchParams);
    if (next === "roles") params.delete("tab");
    else params.set("tab", next);
    setSearchParams(params, { replace: true });
  };

  const { data: stats } = useGetRoleStatsQuery();
  const { data: rolesData } = useGetRbacRolesQuery({
    search: search.trim() || undefined,
    type: typeFilter,
    status: statusFilter,
    sort,
  });
  const { data: matrix } = useGetPermissionsMatrixQuery();
  const { data: catalog } = useGetPermissionCatalogQuery();
  const { data: staffData } = useGetAllRolesQuery({ all: "true" });
  const [createRole] = useCreateRbacRoleMutation();
  const [updateRole] = useUpdateRbacRoleMutation();
  const [setRoleStatus] = useSetRbacRoleStatusMutation();
  const [deleteRole] = useDeleteRbacRoleMutation();
  const [updateStaff] = useUpdateRoleMutation();

  const roles = rolesData?.roles ?? [];
  const modules = catalog?.modules ?? matrix?.modules ?? [];
  const managerRoles = matrix?.roles ?? roles;
  const selected =
    managerRoles.find((role) => role.id === selectedRoleId) ?? managerRoles[0] ?? null;
  const staff = (staffData?.Roles ?? []).filter((person: any) => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return true;
    return [person.fullName, person.email, person.role]
      .map((value) => String(value || "").toLowerCase())
      .some((value) => value.includes(q));
  });
  const totalCodes = modules.reduce((sum, mod) => sum + mod.permissions.length, 0);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const resetFilters = () => {
    setSearch("");
    setTypeFilter("all");
    setStatusFilter("all");
    setSort("name");
  };

  return (
    <PageShell
      kicker="Admin"
      title="Roles & Permissions"
      subtitle="Give each staff role only the pages and actions it needs. Hidden buttons stay locked on the server too."
      actions={
        <div className="rp-header-actions">
          <Button variant="outlined" onClick={() => downloadRoles(roles)}>
            Export
          </Button>
          {can("roles.create") ? (
            <Button variant="contained" onClick={openCreate}>
              Create role
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="rp-page">
        <div className="rp-stats">
          <div className="rp-stat">
            <strong>{stats?.totalRoles ?? "—"}</strong>
            <span>Total roles</span>
          </div>
          <div className="rp-stat">
            <strong>{stats?.customRoles ?? "—"}</strong>
            <span>Custom roles</span>
          </div>
          <div className="rp-stat">
            <strong>{stats?.adminUsers ?? "—"}</strong>
            <span>Staff accounts</span>
          </div>
          <div className="rp-stat">
            <strong>{stats?.totalPermissions ?? "—"}</strong>
            <span>Permissions</span>
          </div>
        </div>

        <div className="rp-tabs" role="tablist">
          <button
            className={tab === "roles" ? "is-active" : ""}
            onClick={() => selectTab("roles")}
          >
            Roles
            <em>{roles.length}</em>
          </button>
          <button
            className={tab === "permissions" ? "is-active" : ""}
            onClick={() => selectTab("permissions")}
          >
            Permission manager
            <em>{managerRoles.length}</em>
          </button>
          <button
            className={tab === "admins" ? "is-active" : ""}
            onClick={() => selectTab("admins")}
          >
            Admin users
            <em>{staffData?.Roles?.length ?? 0}</em>
          </button>
        </div>

        {tab === "roles" ? (
          <>
            <div className="rp-toolbar">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roles"
                aria-label="Search roles"
              />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                aria-label="Role type"
              >
                <option value="all">All types</option>
                <option value="system">System</option>
                <option value="custom">Custom</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                aria-label="Role status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortId)}
                aria-label="Sort roles"
              >
                <option value="name">Sort by name</option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="users">Most staff</option>
              </select>
              <Button size="small" onClick={resetFilters}>
                Reset
              </Button>
            </div>
            <div className="rp-table-wrap">
              <table className="rp-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Type</th>
                    <th>Staff</th>
                    <th>Access</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.length === 0 ? (
                    <tr>
                      <td colSpan={6}>No roles match these filters.</td>
                    </tr>
                  ) : (
                    roles.map((role) => {
                      const granted =
                        role.slug === "super-admin"
                          ? totalCodes
                          : role.permissionCodes.length;
                      const pct = totalCodes
                        ? Math.round((granted / totalCodes) * 100)
                        : 0;
                      return (
                        <tr key={role.id}>
                          <td>
                            <strong>{role.name}</strong>
                            <div className="rp-muted">{role.description || role.slug}</div>
                          </td>
                          <td>
                            <span className={`rp-chip ${role.type === "system" ? "system" : ""}`}>
                              {role.type}
                            </span>
                          </td>
                          <td>{role.usersCount}</td>
                          <td>
                            <div className="rp-meter">
                              <span>
                                {granted}/{totalCodes || "—"}
                              </span>
                              <i style={{ width: `${pct}%` }} />
                            </div>
                          </td>
                          <td>
                            <span className={`rp-chip ${role.isActive ? "" : "off"}`}>
                              {role.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>
                            <div className="rp-actions">
                              <Button
                                size="small"
                                onClick={() => {
                                  setSelectedRoleId(role.id);
                                  selectTab("permissions");
                                }}
                              >
                                Permissions
                              </Button>
                              {role.type === "custom" && can("roles.edit") ? (
                                <Button
                                  size="small"
                                  onClick={() => {
                                    setEditing(role);
                                    setModalOpen(true);
                                  }}
                                >
                                  Edit
                                </Button>
                              ) : null}
                              {role.type === "custom" && can("roles.edit") ? (
                                <Button
                                  size="small"
                                  onClick={() =>
                                    void setRoleStatus({
                                      id: role.id,
                                      isActive: !role.isActive,
                                    })
                                  }
                                >
                                  {role.isActive ? "Deactivate" : "Activate"}
                                </Button>
                              ) : null}
                              {role.type === "custom" && can("roles.delete") ? (
                                <ConfirmDeleteButton
                                  variant="text"
                                  title="Delete role"
                                  message={`Delete “${role.name}”? Staff on this role lose access until you assign another.`}
                                  onConfirm={async () => {
                                    await deleteRole(role.id).unwrap();
                                    ToasterService.showSuccess("Role deleted");
                                  }}
                                />
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <PermissionsOverview modules={modules} roles={managerRoles} />
          </>
        ) : null}

        {tab === "permissions" ? (
          <PermissionManager
            modules={modules}
            roles={managerRoles}
            selected={selected}
            onSelect={setSelectedRoleId}
            canEdit={can("roles.edit")}
            onSave={async (role, codes) => {
              await updateRole({ id: role.id, data: { permissionCodes: codes } }).unwrap();
              ToasterService.showSuccess("Permissions updated");
            }}
          />
        ) : null}

        {tab === "admins" ? (
          <>
            <div className="rp-toolbar">
              <input
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                placeholder="Search staff"
                aria-label="Search staff"
              />
              {can("roles.create") ? (
                <Button variant="contained" onClick={() => navigate("/add-role")}>
                  Add staff
                </Button>
              ) : null}
            </div>
            <div className="rp-table-wrap">
              <table className="rp-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Assign role</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((person: any) => (
                    <tr key={person._id}>
                      <td>{person.fullName}</td>
                      <td>{person.email}</td>
                      <td>{person.role}</td>
                      <td>
                        <span
                          className={`rp-chip ${
                            person.currentStatus === "inactive" ? "off" : ""
                          }`}
                        >
                          {person.currentStatus || "active"}
                        </span>
                      </td>
                      <td>
                        <div className="rp-actions">
                          {can("roles.edit") ? (
                            <select
                              defaultValue={person.roleId || ""}
                              aria-label={`Assign role for ${person.fullName || "staff"}`}
                              onChange={(e) => {
                                const role = managerRoles.find(
                                  (item) => item.id === e.target.value
                                );
                                if (!role) return;
                                void updateStaff({
                                  id: person._id,
                                  data: { roleId: role.id, role: role.slug },
                                });
                              }}
                            >
                              <option value="">Choose role</option>
                              {managerRoles.map((role) => (
                                <option key={role.id} value={role.id}>
                                  {role.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="rp-muted">View only</span>
                          )}
                          {can("roles.edit") ? (
                            <Button
                              size="small"
                              onClick={() => navigate(`/update-role/${person._id}`)}
                            >
                              Edit
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </div>

      {modalOpen ? (
        <RoleModal
          role={editing}
          modules={modules}
          onClose={() => setModalOpen(false)}
          onSubmit={async (payload) => {
            if (editing) {
              await updateRole({ id: editing.id, data: payload }).unwrap();
            } else {
              await createRole(payload).unwrap();
            }
            setModalOpen(false);
            ToasterService.showSuccess(editing ? "Role updated" : "Role created");
          }}
        />
      ) : null}
    </PageShell>
  );
}

function PermissionsOverview({
  modules,
  roles,
}: {
  modules: PermissionModule[];
  roles: RoleData[];
}) {
  if (!modules.length || !roles.length) return null;
  return (
    <section className="rp-overview">
      <header>
        <h2>Permissions overview</h2>
        <p>Quick look at which roles can view each module.</p>
      </header>
      <div className="rp-table-wrap">
        <table className="rp-table rp-table--matrix">
          <thead>
            <tr>
              <th>Module</th>
              {roles.map((role) => (
                <th key={role.id}>{role.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {modules.map((mod) => (
              <tr key={mod.code}>
                <td>{mod.name}</td>
                {roles.map((role) => {
                  const on =
                    role.slug === "super-admin" ||
                    role.permissionCodes.includes(`${mod.code}.view`) ||
                    role.permissionCodes.includes(`${mod.code}.manage`);
                  return (
                    <td key={role.id}>
                      <span className={`rp-dot ${on ? "on" : ""}`} title={on ? "View" : "Hidden"} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PermissionManager({
  modules,
  roles,
  selected,
  onSelect,
  canEdit,
  onSave,
}: {
  modules: PermissionModule[];
  roles: RoleData[];
  selected: RoleData | null;
  onSelect: (id: string) => void;
  canEdit: boolean;
  onSave: (role: RoleData, codes: string[]) => Promise<void>;
}) {
  const [draft, setDraft] = useState<string[] | null>(null);
  const [query, setQuery] = useState("");
  const codes = draft ?? selected?.permissionCodes ?? [];
  const locked = !selected || selected.slug === "super-admin" || selected.type === "system";
  const allCodes = useMemo(
    () => modules.flatMap((mod) => mod.permissions.map((perm) => perm.code)),
    [modules]
  );
  const granted =
    selected?.slug === "super-admin"
      ? allCodes.length
      : allCodes.filter((code) => codes.includes(code)).length;

  const setCodes = (next: string[]) => setDraft(next);

  const toggle = (code: string) => {
    if (locked || !canEdit) return;
    const current = draft ?? selected?.permissionCodes ?? [];
    if (current.includes(code)) {
      setCodes(current.filter((item) => item !== code));
      return;
    }
    const next = [...current, code];
    if (code.endsWith(".manage")) {
      const module = code.slice(0, -".manage".length);
      for (const action of ["view", "create", "edit", "delete"] as const) {
        const extra = `${module}.${action}`;
        if (!next.includes(extra)) next.push(extra);
      }
    }
    setCodes(next);
  };

  const grantModule = (mod: PermissionModule) => {
    if (locked || !canEdit) return;
    const current = new Set(draft ?? selected?.permissionCodes ?? []);
    mod.permissions.forEach((perm) => current.add(perm.code));
    setCodes([...current]);
  };

  const revokeModule = (mod: PermissionModule) => {
    if (locked || !canEdit) return;
    const drop = new Set(mod.permissions.map((perm) => perm.code));
    setCodes((draft ?? selected?.permissionCodes ?? []).filter((code) => !drop.has(code)));
  };

  const visibleModules = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return modules;
    return modules
      .map((mod) => ({
        ...mod,
        permissions: mod.permissions.filter(
          (perm) =>
            perm.name.toLowerCase().includes(q) ||
            perm.code.toLowerCase().includes(q) ||
            mod.name.toLowerCase().includes(q)
        ),
      }))
      .filter((mod) => mod.permissions.length > 0);
  }, [modules, query]);

  return (
    <div className="rp-manager">
      <div className="rp-role-list">
        {roles.map((role) => {
          const count =
            role.slug === "super-admin" ? allCodes.length : role.permissionCodes.length;
          return (
            <button
              key={role.id}
              className={selected?.id === role.id ? "is-active" : ""}
              onClick={() => {
                onSelect(role.id);
                setDraft(null);
              }}
            >
              <strong>{role.name}</strong>
              <span>
                {count} permissions
                {role.type === "system" ? " · locked" : ""}
              </span>
            </button>
          );
        })}
      </div>
      <div>
        {selected ? (
          <>
            <div className="rp-toolbar">
              <div>
                <strong>{selected.name}</strong>
                <div className="rp-muted">
                  {granted} of {allCodes.length} granted
                  {locked ? " · system roles stay locked. Create a custom role to change access." : ""}
                </div>
              </div>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search permissions"
                aria-label="Search permissions"
              />
              {!locked && canEdit ? (
                <>
                  <Button
                    size="small"
                    onClick={() => setCodes(allCodes)}
                  >
                    Grant all
                  </Button>
                  <Button size="small" onClick={() => setCodes([])}>
                    Revoke all
                  </Button>
                  <Button
                    variant="contained"
                    onClick={() => void onSave(selected, codes).then(() => setDraft(null))}
                  >
                    Save permissions
                  </Button>
                </>
              ) : null}
            </div>
            {visibleModules.map((mod) => {
              const onCount = mod.permissions.filter(
                (perm) => selected.slug === "super-admin" || codes.includes(perm.code)
              ).length;
              return (
                <div className="rp-module" key={mod.code}>
                  <header>
                    <div>
                      <strong>{mod.name}</strong>
                      <span>
                        {onCount}/{mod.permissions.length} · {mod.description}
                      </span>
                    </div>
                    {!locked && canEdit ? (
                      <div className="rp-actions">
                        <Button size="small" onClick={() => grantModule(mod)}>
                          Grant module
                        </Button>
                        <Button size="small" onClick={() => revokeModule(mod)}>
                          Revoke
                        </Button>
                      </div>
                    ) : null}
                  </header>
                  <div className="rp-perms">
                    {mod.permissions.map((perm) => {
                      const on =
                        selected.slug === "super-admin" || codes.includes(perm.code);
                      return (
                        <label className="rp-perm" key={perm.code}>
                          <span>
                            {perm.name}
                            <div>{perm.description}</div>
                          </span>
                          <input
                            type="checkbox"
                            checked={on}
                            disabled={locked || !canEdit}
                            onChange={() => toggle(perm.code)}
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </>
        ) : (
          <p>No roles yet.</p>
        )}
      </div>
    </div>
  );
}

function RoleModal({
  role,
  modules,
  onClose,
  onSubmit,
}: {
  role: RoleData | null;
  modules: PermissionModule[];
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [name, setName] = useState(role?.name || "");
  const [description, setDescription] = useState(role?.description || "");
  const [codes, setCodes] = useState<string[]>(role?.permissionCodes || []);

  const toggle = (code: string) => {
    setCodes((prev) => {
      if (prev.includes(code)) return prev.filter((item) => item !== code);
      const next = [...prev, code];
      if (code.endsWith(".manage")) {
        const module = code.slice(0, -".manage".length);
        for (const action of ["view", "create", "edit", "delete"] as const) {
          const extra = `${module}.${action}`;
          if (!next.includes(extra)) next.push(extra);
        }
      }
      return next;
    });
  };

  return (
    <div className="rp-modal" onClick={onClose}>
      <div className="rp-modal__card" onClick={(e) => e.stopPropagation()}>
        <h2>{role ? "Edit role" : "Create role"}</h2>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Description
          <input value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <div className="rp-modal-modules">
          {modules.map((mod) => (
            <section key={mod.code}>
              <header>
                <strong>{mod.name}</strong>
                <button
                  type="button"
                  onClick={() =>
                    setCodes((prev) => {
                      const extra = mod.permissions.map((perm) => perm.code);
                      const allOn = extra.every((code) => prev.includes(code));
                      return allOn
                        ? prev.filter((code) => !extra.includes(code))
                        : Array.from(new Set([...prev, ...extra]));
                    })
                  }
                >
                  Toggle module
                </button>
              </header>
              {mod.permissions.map((perm) => (
                <label key={perm.code}>
                  <input
                    type="checkbox"
                    checked={codes.includes(perm.code)}
                    onChange={() => toggle(perm.code)}
                  />
                  {perm.name}
                </label>
              ))}
            </section>
          ))}
        </div>
        <div className="rp-actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!name.trim()}
            onClick={() =>
              void onSubmit({
                name: name.trim(),
                description: description.trim(),
                permissionCodes: codes,
              })
            }
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
