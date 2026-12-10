import React, {
  Dispatch,
  SetStateAction,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { cn } from "@/src/lib/utils";
import { ChevronDown, Search, X } from "lucide-react";

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

type Status = "Active" | "Inactive" | "Pending";

export interface selectType {
  label: string;
  value: string;
}

interface formMultiSelectType {
  name: string;
  description?: string;
  placeholder: string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  options: selectType[];
  selectLabel?: string;
  onInteract?: (event: React.MouseEvent) => void;
  defaultValue?: string[];
  active?: boolean;
  labelClassName?: string;
  onChange?: (values: string[]) => void;
  value?: string[];
  /** Index-aligned with `value` (valueLabels[i] is the label of value[i]) */
  valueLabels?: string[];
  optional?: boolean;
  maxSelections?: number;
  searchPlaceholder?: string;
  setSearch?: Dispatch<SetStateAction<string>>;
  /** Show "Select All" checkbox above the options list */
  showSelectAll?: boolean;
  /** Label for the Select All checkbox (default: "Select all") */
  selectAllLabel?: string;
  showCheckbox?: boolean;
  /** If provided, renders a ⊕ button inside the trigger (before the chevron) */
  onAdd?: () => void;
}

// Base look of the trigger. Keep this in sync with ui/input.tsx so the
// field looks identical to FormInput (border, radius, bg, focus ring, text size).
const TRIGGER_BASE =
  "flex w-full min-w-0 items-center justify-between gap-2 rounded-md border bg-transparent px-3 text-left font-poppins text-base outline-none transition-[color,box-shadow] md:text-sm";
const TRIGGER_FOCUS = "border-ring ring-[3px] ring-ring/50";

// ── Checkbox SVG ───────────────────────────────────────────────────────────────
const CheckboxIcon = ({
  checked,
  indeterminate,
}: {
  checked: boolean;
  indeterminate?: boolean;
}) => (
  <span
    className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded transition-all
      ${
        checked || indeterminate
          ? "bg-primary text-white"
          : "border border-gray-400 bg-white"
      }`}
  >
    {checked && !indeterminate && (
      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
        <path
          d="M1 4L3.8 7L9 1"
          stroke="white"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )}
    {indeterminate && (
      <svg width="8" height="2" viewBox="0 0 8 2" fill="none">
        <rect x="0" y="0" width="8" height="2" rx="1" fill="white" />
      </svg>
    )}
  </span>
);

// ── Component ──────────────────────────────────────────────────────────────────
const FormMultiSelectInput = ({
  name,
  description,
  placeholder,
  label,
  className,
  disabled = false,
  required = false,
  selectLabel,
  options,
  onInteract,
  value,
  active = false,
  labelClassName,
  optional = false,
  onChange,
  maxSelections,
  searchPlaceholder = "Search options...",
  valueLabels,
  setSearch,
  showSelectAll = false,
  selectAllLabel = "Select all",
  showCheckbox = false,
  onAdd,
}: formMultiSelectType) => {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [width, setWidth] = useState(0);
  const triggerRef = useRef<HTMLDivElement>(null);

  const [selectedCache, setSelectedCache] = useState<Record<string, string>>(
    {},
  );

  // Keep the popover exactly as wide as the trigger, even on resize / rotate
  useLayoutEffect(() => {
    const el = triggerRef.current;
    if (!el) return;

    const update = () => setWidth(el.offsetWidth);
    update();

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Seed cache from valueLabels (edit mode)
  useEffect(() => {
    if (!value?.length || !valueLabels?.length) return;

    setSelectedCache((prev) => {
      let changed = false;
      const next = { ...prev };
      value.forEach((id, index) => {
        const lbl = valueLabels[index];
        if (lbl && next[id] !== lbl) {
          next[id] = lbl;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [value, valueLabels]);

  const getStatusColor = (statusType: Status) => {
    switch (statusType) {
      case "Active":
        return "bg-green-500";
      case "Inactive":
        return "bg-amber-500";
      case "Pending":
        return "bg-blue-500";
      default:
        return "";
    }
  };

  const handleValueToggle = (
    optionValue: string,
    optionLabel: string,
    fieldOnChange: (value: string[]) => void,
    currentValues: string[],
  ) => {
    const isAlreadySelected = currentValues.includes(optionValue);

    const newValues = isAlreadySelected
      ? currentValues.filter((v) => v !== optionValue)
      : maxSelections && currentValues.length >= maxSelections
        ? currentValues
        : [...currentValues, optionValue];

    setSelectedCache((prev) => {
      const next = { ...prev };
      if (!isAlreadySelected) {
        next[optionValue] = optionLabel;
      } else {
        delete next[optionValue];
      }
      return next;
    });

    fieldOnChange(newValues);
    onChange?.(newValues);
  };

  // ── Select All handler ─────────────────────────────────────────────────────
  const handleSelectAll = (
    fieldOnChange: (value: string[]) => void,
    currentValues: string[],
    filtered: selectType[],
  ) => {
    const filteredValues = filtered.map((o) => o.value);
    const allFilteredSelected = filteredValues.every((v) =>
      currentValues.includes(v),
    );

    let newValues: string[];

    if (allFilteredSelected) {
      // Deselect all filtered items
      newValues = currentValues.filter((v) => !filteredValues.includes(v));
      setSelectedCache((prev) => {
        const next = { ...prev };
        filteredValues.forEach((v) => delete next[v]);
        return next;
      });
    } else {
      // Select all filtered items (respects maxSelections)
      const toAdd = filteredValues.filter((v) => !currentValues.includes(v));
      const canAdd = maxSelections
        ? toAdd.slice(0, maxSelections - currentValues.length)
        : toAdd;

      newValues = [...currentValues, ...canAdd];

      setSelectedCache((prev) => {
        const next = { ...prev };
        canAdd.forEach((v) => {
          const opt = filtered.find((o) => o.value === v);
          if (opt) next[v] = opt.label;
        });
        return next;
      });
    }

    fieldOnChange(newValues);
    onChange?.(newValues);
  };

  const removeValue = (
    valueToRemove: string,
    fieldOnChange: (value: string[]) => void,
    currentValues: string[],
  ) => {
    const newValues = currentValues.filter((v) => v !== valueToRemove);

    setSelectedCache((prev) => {
      const next = { ...prev };
      delete next[valueToRemove];
      return next;
    });

    fieldOnChange(newValues);
    onChange?.(newValues);
  };

  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleSearchChange = (val: string) => {
    setSearchTerm(val);
    setSearch?.(val);
  };

  const getDisplayLabel = (selectedValue: string): string => {
    const fromOptions = options.find(
      (opt) => opt.value === selectedValue,
    )?.label;
    if (fromOptions) return fromOptions;
    return selectedCache[selectedValue] || selectedValue;
  };

  // Only auto-focus the search box on devices with a real pointer. On phones it
  // would pop the keyboard up and cover the options list.
  const canAutoFocus =
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(hover: hover)").matches;

  return (
    <FormField
      name={name}
      render={({ field, fieldState }) => {
        const currentValues: string[] = value || field.value || [];

        // Select All state for filtered list
        const filteredValues = filteredOptions.map((o) => o.value);
        const allFilteredSelected =
          filteredValues.length > 0 &&
          filteredValues.every((v) => currentValues.includes(v));
        const someFilteredSelected =
          filteredValues.some((v) => currentValues.includes(v)) &&
          !allFilteredSelected;

        return (
          <FormItem
            className={cn(
              "flex min-h-[63px] w-full max-w-[508px] flex-col gap-[10px] space-y-0",
              className,
            )}
          >
            {label && (
              <FormLabel
                className={cn(
                  "flex gap-1 font-poppins text-[12px] font-medium leading-[100%] tracking-[0%] text-black",
                  labelClassName,
                )}
              >
                {label}
                {required && (
                  <span className="text-[12px] font-medium text-red-500">
                    *
                  </span>
                )}
                {optional && !required && (
                  <span className="text-[12px] font-medium text-black">
                    (Optional)
                  </span>
                )}
              </FormLabel>
            )}

            <FormControl>
              <Popover
                open={open}
                onOpenChange={(next) => {
                  if (!next) {
                    setSearchTerm("");
                    setSearch?.("");
                  }
                  setOpen(next);
                }}
              >
                <PopoverTrigger className="block w-full text-left">
                  <div
                    ref={triggerRef}
                    role="button"
                    aria-expanded={open}
                    aria-haspopup="listbox"
                    aria-invalid={!!fieldState.error}
                    className={cn(
                      TRIGGER_BASE,
                      "cursor-pointer ",
                      
                      currentValues.length > 0 ? "min-h-9 py-[5px]" : "h-9",
                      fieldState.error ? "border-red-500" : "border-input",
                      open && !fieldState.error && TRIGGER_FOCUS,
                      disabled && "pointer-events-none opacity-50",
                    )}
                    onClick={(e) => {
                      if (onInteract) onInteract(e);
                    }}
                  >
                    {/* Left: selected chips or placeholder */}
                    <div
                      className={cn(
                        "flex min-w-0 flex-1 flex-wrap items-center gap-1",
                        // many chips: scroll inside the field instead of growing forever
                        "max-h-[88px] overflow-y-auto",
                      )}
                    >
                      {currentValues.length > 0 ? (
                        currentValues.map((selectedValue) => {
                          const displayLabel = getDisplayLabel(selectedValue);

                          return (
                            <div
                              key={selectedValue}
                              title={displayLabel}
                              className="flex min-w-0 max-w-full items-center rounded-md bg-[#E5E5E5] px-2 py-1 text-[12px] leading-none sm:max-w-[200px]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {active && (
                                <span
                                  className={`mr-1 inline-block h-2 w-2 shrink-0 rounded-full ${getStatusColor(selectedValue as Status)}`}
                                />
                              )}
                              <span className="mr-1 truncate">
                                {displayLabel}
                              </span>
                              {!disabled && (
                                <span
                                  role="button"
                                  tabIndex={-1}
                                  aria-label={`Remove ${displayLabel}`}
                                  className="-mr-1 flex shrink-0 items-center justify-center p-1 hover:text-red-500"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeValue(
                                      selectedValue,
                                      field.onChange,
                                      currentValues,
                                    );
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </span>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <span className="truncate font-normal text-muted-foreground">
                          {placeholder}
                        </span>
                      )}
                    </div>

                    {onAdd && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          onAdd();
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            e.preventDefault();
                            onAdd();
                          }
                        }}
                        className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-primary text-primary transition-colors hover:border-[#4B1D6E] hover:text-[#4B1D6E]"
                      >
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <line x1="12" y1="5" x2="12" y2="19" />
                          <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                      </span>
                    )}

                    <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
                  </div>
                </PopoverTrigger>

                <PopoverContent
                  className="overflow-hidden p-0 font-poppins border-zinc-200 bg-[#efefef] "
                  style={{
                    width: width
                      ? `${width}px`
                      : "var(--radix-popover-trigger-width) ",
                    maxWidth: "calc(100vw - 1.5rem)",
                  }}
                  onWheel={(e) => e.stopPropagation()}
                >
                  {/* Search */}
                  <div className="border-b border-gray-100 p-2">
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <input
                        autoFocus={canAutoFocus}
                        type="text"
                        className="w-full rounded-md border border-gray-200 py-2 pl-8 pr-3 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:text-sm"
                        placeholder={searchPlaceholder}
                        value={searchTerm}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        onPointerDown={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>

                  {/* Select All row */}
                  {showSelectAll &&
                    filteredOptions.length > 0 &&
                    !maxSelections && (
                      <div className="border-b border-gray-100 px-2 pb-1 pt-2">
                        <div
                          className="flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-2.5 hover:bg-accent sm:py-1.5"
                          onClick={() =>
                            handleSelectAll(
                              field.onChange,
                              currentValues,
                              filteredOptions,
                            )
                          }
                        >
                          <CheckboxIcon
                            checked={allFilteredSelected}
                            indeterminate={someFilteredSelected}
                          />
                          <span className="text-sm font-medium text-[#444]">
                            {selectAllLabel}
                          </span>
                          {currentValues.length > 0 && (
                            <span className="ml-auto text-xs text-gray-400">
                              {currentValues.length} selected
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                  {/* Options */}
                  <div
                    className="max-h-[min(14rem,40dvh)] overflow-y-auto overscroll-contain p-1"
                    onWheel={(e) => e.stopPropagation()}
                  >
                    {selectLabel && (
                      <div className="px-2 py-1.5 text-sm font-semibold text-gray-900">
                        {selectLabel}
                      </div>
                    )}

                    {filteredOptions.length === 0 ? (
                      <div className="px-2 py-3 text-center text-sm text-gray-500">
                        {searchTerm
                          ? `No results found for "${searchTerm}"`
                          : "No options available"}
                      </div>
                    ) : (
                      filteredOptions.map((item) => {
                        const isSelected = currentValues.includes(item.value);
                        const isDisabledOption =
                          maxSelections &&
                          !isSelected &&
                          currentValues.length >= maxSelections;

                        return (
                          <div
                            key={item.value}
                            className={`relative flex cursor-pointer select-none rounded-sm px-2 py-2.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground sm:py-2
                              ${isSelected ? "bg-blue-50 text-primary" : ""}
                              ${isDisabledOption ? "cursor-not-allowed opacity-50" : ""}`}
                            onClick={() => {
                              if (!isDisabledOption) {
                                handleValueToggle(
                                  item.value,
                                  item.label,
                                  field.onChange,
                                  currentValues,
                                );
                              }
                            }}
                          >
                            <div
                              className={`flex w-full items-start ${
                                showCheckbox ? "gap-3" : ""
                              }`}
                            >
                              {showCheckbox && (
                                <CheckboxIcon checked={isSelected} />
                              )}

                              <span className="flex-1 whitespace-normal break-words leading-snug">
                                {item.label}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            </FormControl>

            {description && <FormDescription>{description}</FormDescription>}
            {maxSelections && (
              <FormDescription className="text-sm text-gray-500">
                Maximum {maxSelections} selections allowed. Selected:{" "}
                {currentValues.length}
              </FormDescription>
            )}
            <FormMessage className="text-[12px]" />
          </FormItem>
        );
      }}
    />
  );
};

export default FormMultiSelectInput;