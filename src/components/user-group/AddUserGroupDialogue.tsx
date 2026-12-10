"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { MODULES, usePermissions } from "@/src/hooks/usePermissions";
import NoPermission from "../common/NoPermission";
import { Button } from "../ui/button";
import UserGroupNameInput from "../form/UserGroupFormInput";
import { USER_GROUP_ROUTE } from "./UserGroupTable";

import { ListModulesApi } from "@/src/api/modules/api/getAll";
import { ListPrivilegesByIdApi } from "@/src/api/privilege/api/getById";
import { useAddPrivilege } from "@/src/api/privilege/hooks/create.hook";
import { useEditPrivilege } from "@/src/api/privilege/hooks/update.hook";
import { AddPrivilegePayload } from "@/src/interfaces/privilege/create.type";

// ── Types ──────────────────────────────────────────────────────────────
type PermKey = "create" | "view" | "edit" | "delete";
type Permission = Record<PermKey, boolean>;

interface ModuleRow {
  id: string;
  label: string;
  identity: string;
  permissions: Permission;
}

interface AddUserGroupProps {
  isEdit?: boolean;
  groupId?: string;
}

const LIST_ROUTE = USER_GROUP_ROUTE;

// Every group is saved with this role
const DEFAULT_ROLES = ["user"];

const PERM_KEYS: PermKey[] = ["create", "view", "edit", "delete"];
const COLUMN_LABELS: Record<PermKey, string> = {
  create: "Create",
  view: "View",
  edit: "Edit",
  delete: "Delete",
};

// Modules that can only be viewed (no create / edit / delete)
const VIEW_ONLY = ["reports"];
const isViewOnly = (identity?: string) =>
  VIEW_ONLY.includes((identity ?? "").toLowerCase());

const emptyPerm: Permission = {
  create: false,
  view: false,
  edit: false,
  delete: false,
};

const isRowFull = (row: ModuleRow) =>
  isViewOnly(row.identity)
    ? row.permissions.view
    : PERM_KEYS.every((k) => row.permissions[k]);

const fullPerm = (identity: string): Permission =>
  isViewOnly(identity)
    ? { create: false, view: true, edit: false, delete: false }
    : { create: true, view: true, edit: true, delete: true };

// Desktop grid (lg and above)
const COLS =
  "grid grid-cols-[minmax(180px,1fr)_repeat(4,minmax(80px,120px))_110px]";

// ── Toggle Switch ──────────────────────────────────────────────────────
const Toggle = ({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
  label?: string;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={onChange}
    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 before:absolute before:-inset-2 before:content-[''] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-30 ${
      checked ? "bg-primary" : "bg-gray-300"
    }`}
  >
    <span
      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
        checked ? "translate-x-[18px]" : "translate-x-1"
      }`}
    />
  </button>
);

// ── Full Access pill ───────────────────────────────────────────────────
const FullAccessButton = ({
  active,
  onClick,
}: {
  active: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`shrink-0 cursor-pointer whitespace-nowrap rounded px-2.5 py-1.5 text-[12px] font-normal transition-colors lg:text-[13px] ${
      active
        ? "bg-[#c4d5df] text-[#5C5C5C] hover:bg-gray-200"
        : "bg-gray-100 text-gray-400 hover:bg-gray-200"
    }`}
  >
    Full Access
  </button>
);

// ── Loading skeleton ───────────────────────────────────────────────────
export function UserGroupSkeleton() {
  const bar = "animate-pulse rounded bg-gray-200";
  return (
    <div className="min-h-screen p-1">
      <div className="mb-4 sm:mb-6">
        <div className={`mb-2 h-6 w-36 sm:h-7 sm:w-48 ${bar}`} />
        <div className={`h-4 w-24 sm:h-5 sm:w-32 ${bar}`} />
      </div>
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-7 lg:p-9">
        <div className={`mb-4 h-6 w-32 ${bar}`} />
        <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className={`h-[46px] ${bar}`} />
          <div className={`h-[46px] ${bar}`} />
        </div>
        <div className={`mb-5 h-[46px] ${bar}`} />
        <div className="overflow-hidden rounded-lg border border-gray-200">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 border-b border-gray-100 px-4 py-4 last:border-b-0"
            >
              <div className={`h-4 w-28 sm:w-44 ${bar}`} />
              <div className="hidden gap-10 lg:flex">
                {[1, 2, 3, 4].map((t) => (
                  <div key={t} className={`h-5 w-9 rounded-full ${bar}`} />
                ))}
              </div>
              <div className={`h-7 w-20 shrink-0 ${bar}`} />
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <div className={`h-9 w-full sm:w-20 ${bar}`} />
          <div className={`h-9 w-full sm:w-24 ${bar}`} />
        </div>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────
const AddUserGroup = ({ isEdit, groupId }: AddUserGroupProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const { canCreate, canUpdate, isLoaded } = usePermissions(MODULES.PRIVILEGE);
  const hasRequiredPermission = isEdit ? canUpdate : canCreate;
  const breadcrumb = pathname
    .split("/")
    .filter(Boolean)
    .slice(1)
    .filter((segment) => !/^[a-f0-9]{24}$/i.test(segment))
    .join(" / ");

  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [rows, setRows] = useState<ModuleRow[]>([]);
  const [ready, setReady] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [errors, setErrors] = useState<{
    groupName?: string;
    permissions?: string;
  }>({});
  const [currentAction, setCurrentAction] = useState<"save" | null>(null);

  const isAdminAccess = rows.length > 0 && rows.every(isRowFull);

  // ── Fetch modules ──
  const {
    data: modulesData,
    isError: modulesError,
    refetch: refetchModules,
  } = useQuery({
    queryKey: ["modules", "all"],
    queryFn: () => ListModulesApi({ page: 1, limit: 100 }),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: isLoaded && hasRequiredPermission,
  });

  // ── Fetch existing group (edit mode only) ──
  const {
    data: existingRes,
    isFetching: groupFetching,
    isError: groupError,
    refetch: refetchGroup,
  } = useQuery({
    queryKey: ["privilegeById", groupId],
    queryFn: () => ListPrivilegesByIdApi(groupId!),
    enabled: isLoaded && hasRequiredPermission && !!isEdit && !!groupId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });

  // Works whether the by-id response is wrapped in { data } or returned bare
  const existingGroup: any = (existingRes as any)?.data ?? existingRes;

  // ── Initialise the form ONCE (modules + saved permissions) ──
  useEffect(() => {
    if (ready) return;

    const modules = modulesData?.data;
    if (!Array.isArray(modules)) return;

    if (isEdit && (!existingGroup || groupFetching)) return;

    const saved: any[] = (isEdit && existingGroup?.modulePermissions) || [];

    const next: ModuleRow[] = modules
      .filter((m) => m.isActive !== false && !m.isDeleted)
      .map((module) => {
        const match = saved.find((p) => {
          const savedId =
            typeof p.moduleId === "object" ? p.moduleId?._id : p.moduleId;
          return String(savedId) === String(module._id);
        });

        return {
          id: module._id,
          label: module.label || module.identity,
          identity: module.identity,
          permissions: {
            create: match?.canCreate ?? false,
            view: match?.canRead ?? false,
            edit: match?.canUpdate ?? false,
            delete: match?.canDelete ?? false,
          },
        };
      });

    setRows(next);

    if (isEdit && existingGroup) {
      setGroupName(existingGroup.name ?? "");
      setDescription(existingGroup.description ?? "");
    }

    setReady(true);
  }, [ready, modulesData, existingGroup, groupFetching, isEdit]);

  // ── Mutations ──
  const addMutation = useAddPrivilege();
  const updateMutation = useEditPrivilege();
  const isPending = addMutation.isPending || updateMutation.isPending;

  // ── Handlers ──
  const clearPermError = () =>
    setErrors((prev) => ({ ...prev, permissions: undefined }));

  const togglePermission = (rowId: string, key: PermKey) => {
    setIsDirty(true);
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== rowId) return r;
        if (isViewOnly(r.identity) && key !== "view") return r;
        return {
          ...r,
          permissions: { ...r.permissions, [key]: !r.permissions[key] },
        };
      }),
    );
    clearPermError();
  };

  const toggleRowFullAccess = (rowId: string) => {
    setIsDirty(true);
    setRows((prev) =>
      prev.map((r) =>
        r.id !== rowId
          ? r
          : {
              ...r,
              permissions: isRowFull(r) ? { ...emptyPerm } : fullPerm(r.identity),
            },
      ),
    );
    clearPermError();
  };

  const handleAdminAccess = () => {
    setIsDirty(true);
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        permissions: isAdminAccess ? { ...emptyPerm } : fullPerm(r.identity),
      })),
    );
    clearPermError();
  };

  const handleCancel = () => {
    if (isDirty && !window.confirm("Discard your unsaved changes?")) return;
    router.push(LIST_ROUTE);
  };

  const validate = (): boolean => {
    const newErrors: typeof errors = {};
    if (!groupName.trim()) newErrors.groupName = "User group name is required.";

    const hasAny = rows.some((r) => Object.values(r.permissions).some(Boolean));
    if (!hasAny) newErrors.permissions = "Please enable at least one permission.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    setCurrentAction("save");

    const payload: AddPrivilegePayload = {
      name: groupName.trim(),
      description: description.trim(),
      roles: DEFAULT_ROLES,
      modulePermissions: rows
        .filter((r) => Object.values(r.permissions).some(Boolean))
        .map((r) => ({
          moduleId: r.id,
          canCreate: r.permissions.create,
          canRead: r.permissions.view,
          canUpdate: r.permissions.edit,
          canDelete: r.permissions.delete,
        })),
    };

    const options = {
      onSuccess: () => {
        setIsDirty(false);
        setCurrentAction(null);
        router.push(LIST_ROUTE);
      },
      onError: () => setCurrentAction(null),
    };

    if (isEdit && groupId)
      updateMutation.mutate({ id: groupId, value: payload }, options);
    else addMutation.mutate(payload, options);
  };

  const loadError = modulesError || (!!isEdit && groupError);
  const isPageLoading = !isLoaded || (hasRequiredPermission && !ready && !loadError);

  // ── Loading skeleton ──
  if (isPageLoading) {
    return <UserGroupSkeleton />;
  }

  if (isLoaded && !hasRequiredPermission) {
    return (
      <NoPermission
        message={
          isEdit
            ? "You do not have permission to edit user groups."
            : "You do not have permission to create user groups."
        }
      />
    );
  }

  // ── Load error ──
  if (loadError && !ready) {
    return (
      <div className="min-h-screen p-1">
        <div className="rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-9">
          <p className="mb-4 text-[15px] text-gray-700">
            Something went wrong while loading this page.
          </p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
            <Button
              type="button"
              variant="cancel"
              onClick={() => router.push(LIST_ROUTE)}
              className="w-full sm:w-auto"
            >
              Back
            </Button>
            <Button
              type="button"
              variant="save"
              onClick={() => {
                refetchModules();
                if (isEdit) refetchGroup();
              }}
              className="w-full sm:w-auto"
            >
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-1">
      {/* Page Header */}
      <div className="mb-4 sm:mb-6">
        <h1 className="text-[20px] font-medium text-[#000000] sm:text-[22px]">
          {isEdit ? "Edit User Group" : "Add User Group"}
        </h1>
        {breadcrumb && (
          <p className="mt-0.5 break-words text-[14px] font-normal text-[#000000] sm:text-[16px]">
            {breadcrumb}
          </p>
        )}
      </div>

      {/* Card */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-7 lg:p-9">
        <h2 className="mb-4 text-[18px] font-medium text-[#000000] sm:text-[20px]">
          User Group
        </h2>

        {/* Name + Admin Access */}
        <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-1">
            <UserGroupNameInput
              value={groupName}
              onChange={(e) => {
                setIsDirty(true);
                setGroupName(e.target.value);
                if (e.target.value.trim()) {
                  setErrors((prev) => ({ ...prev, groupName: undefined }));
                }
              }}
              containerClassName="flex-1"
            />
            {errors.groupName && (
              <p className="mt-0.5 text-[13px] text-red-500">{errors.groupName}</p>
            )}
          </div>

          <Button
            type="button"
            variant={isAdminAccess ? "create" : "create"}
            onClick={handleAdminAccess}
            className="h-[46px] w-full rounded-md px-4"
          >
            {isAdminAccess ? "Remove Admin Access" : "Admin Access"}
          </Button>
        </div>

        {/* Description (full width) */}
        <div className="mb-5">
          <input
            type="text"
            value={description}
            onChange={(e) => {
              setIsDirty(true);
              setDescription(e.target.value);
            }}
            placeholder="Description"
            aria-label="Description"
            className="h-[46px] w-full rounded-md border border-gray-200 bg-white px-3 text-base placeholder:text-[#4D4D4D] focus:outline-none focus:ring-2 focus:ring-primary/20 sm:text-sm"
          />
        </div>

        {errors.permissions && (
          <p className="mb-3 text-[13px] text-red-500">{errors.permissions}</p>
        )}

        {/* Permissions */}
        <div className="overflow-hidden rounded-lg border border-gray-200">
          {/* ── TABLE (lg and above) ── */}
          <div className="hidden overflow-x-auto lg:block">
            <div className="min-w-[640px]">
              <div className={`${COLS} border-b border-gray-200 bg-white`}>
                <div className="px-4 py-3" />
                {PERM_KEYS.map((k) => (
                  <div
                    key={k}
                    className="px-2 py-3 text-center text-[16px] font-medium text-[#8B8B8B] xl:text-[18px]"
                  >
                    {COLUMN_LABELS[k]}
                  </div>
                ))}
                <div />
              </div>

              {rows.map((row) => {
                const viewOnly = isViewOnly(row.identity);
                return (
                  <div
                    key={row.id}
                    className={`${COLS} items-center border-b border-gray-200 transition-colors last:border-b-0 hover:bg-gray-50`}
                  >
                    <div className="break-words px-4 py-3 text-[15px] font-normal text-[#606060]">
                      {row.label}
                    </div>
                    {PERM_KEYS.map((key) => {
                      const disabled = viewOnly && key !== "view";
                      return (
                        <div key={key} className="flex items-center justify-center px-1 py-2">
                          <Toggle
                            label={`${row.label} ${COLUMN_LABELS[key]}`}
                            checked={disabled ? false : row.permissions[key]}
                            disabled={disabled}
                            onChange={() => togglePermission(row.id, key)}
                          />
                        </div>
                      );
                    })}
                    <div className="flex items-center justify-center px-2 py-2">
                      <FullAccessButton
                        active={isRowFull(row)}
                        onClick={() => toggleRowFullAccess(row.id)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── CARDS (below lg) ── */}
          <div className="divide-y divide-gray-200 lg:hidden">
            {rows.map((row) => {
              const viewOnly = isViewOnly(row.identity);
              return (
                <div key={row.id} className="px-3 py-3 sm:px-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="min-w-0 break-words text-[14px] font-medium text-[#606060] sm:text-[15px]">
                      {row.label}
                    </p>
                    <FullAccessButton
                      active={isRowFull(row)}
                      onClick={() => toggleRowFullAccess(row.id)}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
                    {PERM_KEYS.map((key) => {
                      const disabled = viewOnly && key !== "view";
                      return (
                        <div key={key} className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[13px] ${
                              disabled ? "text-gray-300" : "text-[#8B8B8B]"
                            }`}
                          >
                            {COLUMN_LABELS[key]}
                          </span>
                          <Toggle
                            label={`${row.label} ${COLUMN_LABELS[key]}`}
                            checked={disabled ? false : row.permissions[key]}
                            disabled={disabled}
                            onChange={() => togglePermission(row.id, key)}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {rows.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-400">No modules found.</p>
          )}
        </div>

        {/* Footer */}
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            onClick={handleCancel}
            variant="cancel"
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            variant="create"
            disabled={isPending}
            className="w-full sm:w-auto"
          >
            {currentAction === "save" && isPending
              ? isEdit
                ? "Saving..."
                : "Creating..."
              : isEdit
                ? "Save Changes"
                : "Create"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AddUserGroup;