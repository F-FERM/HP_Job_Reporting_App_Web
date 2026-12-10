"use client";

import { useState, useEffect, KeyboardEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "../ui/button";
import UserGroupNameInput from "../form/UserGroupFormInput";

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

const LIST_ROUTE = "/job-reporting/settings/user-group";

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
    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 before:absolute before:-inset-2 before:content-[''] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-30 disabled:cursor-not-allowed ${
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
    className={`px-2.5 py-1.5 rounded text-[12px] lg:text-[13px] font-normal transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
      active
        ? "bg-[#EAE4EA] text-[#5C5C5C] hover:bg-gray-200"
        : "bg-gray-100 text-gray-400 hover:bg-gray-200"
    }`}
  >
    Full Access
  </button>
);

// ── Roles chip input ───────────────────────────────────────────────────
const RolesInput = ({
  roles,
  onChange,
}: {
  roles: string[];
  onChange: (next: string[]) => void;
}) => {
  const [text, setText] = useState("");

  const addRole = (raw: string) => {
    const value = raw.trim().replace(/,$/, "").trim();
    if (!value) return;
    if (roles.some((r) => r.toLowerCase() === value.toLowerCase())) {
      setText("");
      return;
    }
    onChange([...roles, value]);
    setText("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addRole(text);
    } else if (e.key === "Backspace" && !text && roles.length) {
      onChange(roles.slice(0, -1));
    }
  };

  return (
    <div className="min-h-[46px] w-full flex flex-wrap items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-md bg-white focus-within:ring-2 focus-within:ring-primary/20">
      {roles.map((role) => (
        <span
          key={role}
          className="inline-flex max-w-full items-center gap-1 pl-2.5 pr-1.5 py-0.5 rounded-full bg-gray-100 text-[13px] text-gray-700"
        >
          <span className="truncate">{role}</span>
          <button
            type="button"
            aria-label={`Remove ${role}`}
            onClick={() => onChange(roles.filter((r) => r !== role))}
            className="p-1 rounded-full hover:bg-gray-200 cursor-pointer"
          >
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => addRole(text)}
        placeholder={roles.length ? "Add another..." : "Type a role and press Enter"}
        className="flex-1 min-w-[120px] h-8 text-sm bg-transparent outline-none placeholder:text-[#4D4D4D]"
      />
    </div>
  );
};

// ── Main Component ─────────────────────────────────────────────────────
const AddUserGroup = ({ isEdit, groupId }: AddUserGroupProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const breadcrumb = pathname
    .split("/")
    .filter(Boolean)
    .slice(1)
    .filter((segment) => !/^[a-f0-9]{24}$/i.test(segment))
    .join(" / ");

  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [rows, setRows] = useState<ModuleRow[]>([]);
  const [ready, setReady] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [errors, setErrors] = useState<{
    groupName?: string;
    permissions?: string;
  }>({});
  const [currentAction, setCurrentAction] = useState<"save" | null>(null);

  const isAdminAccess = rows.length > 0 && rows.every(isRowFull);

  // ── Fetch modules (data is a plain Modules[]) ──
  const {
    data: modulesData,
    isError: modulesError,
    refetch: refetchModules,
  } = useQuery({
    queryKey: ["modules", "all"],
    queryFn: () => ListModulesApi({ page: 1, limit: 100 }),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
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
    enabled: !!isEdit && !!groupId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });

  // Works whether the by-id response is wrapped in { data } or returned bare
  const existingGroup: any = (existingRes as any)?.data ?? existingRes;

  // ── Initialise the form ONCE (modules + saved permissions) ──
  // Doing it once means a background refetch can never wipe unsaved edits.
  useEffect(() => {
    if (ready) return;

    const modules = modulesData?.data;
    if (!Array.isArray(modules)) return;

    // In edit mode wait for fresh group data (not a stale cached copy)
    if (isEdit && (!existingGroup || groupFetching)) return;

    const saved: any[] = (isEdit && existingGroup?.modulePermissions) || [];

    const next: ModuleRow[] = modules.map((module) => {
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
      setRoles(existingGroup.roles ?? []);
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
      roles,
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
  const isPageLoading = !ready && !loadError;

  // ── Loading skeleton ──
  if (isPageLoading) {
    const bar = "bg-gray-200 rounded animate-pulse";
    return (
      <div className="min-h-screen p-1">
        <div className="mb-4 sm:mb-6">
          <div className={`h-6 sm:h-7 w-36 sm:w-48 mb-2 ${bar}`} />
          <div className={`h-4 sm:h-5 w-24 sm:w-32 ${bar}`} />
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-7 lg:p-9">
          <div className={`h-6 w-32 mb-4 ${bar}`} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <div className={`h-[46px] ${bar}`} />
            <div className={`h-[46px] ${bar}`} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
            <div className={`h-[46px] ${bar}`} />
            <div className={`h-[46px] ${bar}`} />
          </div>
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-4 px-4 py-4 border-b border-gray-100 last:border-b-0"
              >
                <div className={`h-4 w-28 sm:w-44 ${bar}`} />
                <div className="hidden lg:flex gap-10">
                  {[1, 2, 3, 4].map((t) => (
                    <div key={t} className={`h-5 w-9 rounded-full ${bar}`} />
                  ))}
                </div>
                <div className={`h-7 w-20 shrink-0 ${bar}`} />
              </div>
            ))}
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-5">
            <div className={`h-9 w-full sm:w-20 ${bar}`} />
            <div className={`h-9 w-full sm:w-24 ${bar}`} />
          </div>
        </div>
      </div>
    );
  }

  // ── Load error ──
  if (loadError && !ready) {
    return (
      <div className="min-h-screen p-1">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sm:p-9 text-center">
          <p className="text-[15px] text-gray-700 mb-4">
            Something went wrong while loading this page.
          </p>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-center gap-3">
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
        <h1 className="text-[20px] sm:text-[22px] font-medium text-[#000000]">
          {isEdit ? "Edit User Group" : "Add User Group"}
        </h1>
        {breadcrumb && (
          <p className="text-[14px] sm:text-[16px] font-normal mt-0.5 text-[#000000] break-words">
            {breadcrumb}
          </p>
        )}
      </div>

      {/* Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden p-4 sm:p-7 lg:p-9">
        <h2 className="text-[18px] sm:text-[20px] font-medium text-[#000000] mb-4">
          User Group
        </h2>

        {/* Name + Admin Access */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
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
              <p className="text-red-500 text-[13px] mt-0.5">{errors.groupName}</p>
            )}
          </div>

          <Button
            type="button"
            variant={isAdminAccess ? "cancel" : "create"}
            onClick={handleAdminAccess}
            className="h-[46px] w-full px-4 rounded-md"
          >
            {isAdminAccess ? "Remove Admin Access" : "Admin Access"}
          </Button>
        </div>

        {/* Description + Roles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
          <input
            type="text"
            value={description}
            onChange={(e) => {
              setIsDirty(true);
              setDescription(e.target.value);
            }}
            placeholder="Description"
            className="w-full h-[46px] px-3 text-sm border border-gray-200 rounded-md bg-white placeholder:text-[#4D4D4D] focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <RolesInput
            roles={roles}
            onChange={(next) => {
              setIsDirty(true);
              setRoles(next);
            }}
          />
        </div>

        {errors.permissions && (
          <p className="text-red-500 text-[13px] mb-3">{errors.permissions}</p>
        )}

        {/* Permissions */}
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          {/* ── TABLE (lg and above) ── */}
          <div className="hidden lg:block overflow-x-auto">
            <div className="min-w-[640px]">
              <div className={`${COLS} bg-white border-b border-gray-200`}>
                <div className="py-3 px-4" />
                {PERM_KEYS.map((k) => (
                  <div
                    key={k}
                    className="py-3 px-2 text-[16px] xl:text-[18px] font-medium text-[#8B8B8B] text-center"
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
                    className={`${COLS} items-center border-b border-gray-200 last:border-b-0 hover:bg-gray-50 transition-colors`}
                  >
                    <div className="py-3 px-4 text-[15px] font-normal text-[#606060] break-words">
                      {row.label}
                    </div>
                    {PERM_KEYS.map((key) => {
                      const disabled = viewOnly && key !== "view";
                      return (
                        <div key={key} className="flex items-center justify-center py-2 px-1">
                          <Toggle
                            label={`${row.label} ${COLUMN_LABELS[key]}`}
                            checked={disabled ? false : row.permissions[key]}
                            disabled={disabled}
                            onChange={() => togglePermission(row.id, key)}
                          />
                        </div>
                      );
                    })}
                    <div className="flex items-center justify-center py-2 px-2">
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
          <div className="lg:hidden divide-y divide-gray-200">
            {rows.map((row) => {
              const viewOnly = isViewOnly(row.identity);
              return (
                <div key={row.id} className="px-3 sm:px-4 py-3">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <p className="text-[14px] sm:text-[15px] font-medium text-[#606060] break-words min-w-0">
                      {row.label}
                    </p>
                    <FullAccessButton
                      active={isRowFull(row)}
                      onClick={() => toggleRowFullAccess(row.id)}
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3">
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
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 mt-5">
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