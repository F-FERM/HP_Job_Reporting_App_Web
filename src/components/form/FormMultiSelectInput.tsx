import React, {
  Dispatch,
  SetStateAction,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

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
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";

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

// ── Checkbox SVG ───────────────────────────────────────────────────────────────
const CheckboxIcon = ({
  checked,
  indeterminate,
}: {
  checked: boolean;
  indeterminate?: boolean;
}) => (
  <span
    className={`inline-flex items-center justify-center w-4 h-4 rounded shrink-0 transition-all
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
  disabled = false,
  required = false,
  selectLabel,
  options,
  onInteract,
  defaultValue = [],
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

  useLayoutEffect(() => {
    if (triggerRef.current) {
      setWidth(triggerRef.current.offsetWidth);
    }
  }, []);

  // Seed cache from valueLabels (edit mode)
  useEffect(() => {
    if (!value?.length || !valueLabels?.length) return;

    setSelectedCache((prev) => {
      const next = { ...prev };
      value.forEach((id, index) => {
        if (valueLabels[index]) {
          next[id] = valueLabels[index];
        }
      });
      return next;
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
          <FormItem>
            <FormLabel
              className={`flex gap-2 text-base text-[#676767] font-normal mb-2 ${labelClassName}`}
            >
              {label}
              {required && (
                <span className="text-red-500 text-base font-medium">*</span>
              )}
              {optional && (
                <span className="text-zinc-500 text-base font-normal">
                  (Optional)
                </span>
              )}
            </FormLabel>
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
                <PopoverTrigger >
                  <div
                    ref={triggerRef}
                    role="button"
                    aria-expanded={open}
                    aria-haspopup="listbox"
                    className={`flex justify-between items-center gap-2
                      ${currentValues.length > 0 ? "min-h-10 py-2" : "h-10"}
                      px-3
                      text-base font-normal
                      border rounded-md
                      transition-all duration-200
                      bg-[#F5F5F5]
                      cursor-pointer
                      ${disabled ? "opacity-50 pointer-events-none" : ""}
                      ${fieldState.error ? "border-red-500" : "border-gray-200"}`}
                    onClick={(e) => {
                      if (onInteract) onInteract(e);
                    }}
                  >
                    {/* Left: selected chips or placeholder */}
                    <div className="flex flex-wrap items-center gap-1 flex-1 min-w-0">
                      {currentValues.length > 0 ? (
                        currentValues.map((selectedValue) => {
                          const displayLabel = getDisplayLabel(selectedValue);

                          return (
                            <Tooltip key={selectedValue}>
                              <TooltipTrigger >
                                <div
                                  className="flex items-center bg-[#E5E5E5] rounded-md px-2 py-1 text-xs max-w-[200px] cursor-help"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {active && (
                                    <span
                                      className={`inline-block w-2 h-2 mr-1 rounded-full shrink-0 ${getStatusColor(selectedValue as Status)}`}
                                    />
                                  )}
                                  <span className="mr-1 truncate">
                                    {displayLabel}
                                  </span>
                                  {!disabled && (
                                    <X
                                      className="h-3 w-3 cursor-pointer hover:text-red-500 shrink-0"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        removeValue(
                                          selectedValue,
                                          field.onChange,
                                          currentValues,
                                        );
                                      }}
                                    />
                                  )}
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{displayLabel}</p>
                              </TooltipContent>
                            </Tooltip>
                          );
                        })
                      ) : (
                        <span className="text-[#BCBCBC] text-base font-normal truncate">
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
                        className="ml-2 shrink-0 flex items-center justify-center w-5 h-5 cursor-pointer rounded-full border border-primary text-primary hover:border-[#4B1D6E] hover:text-[#4B1D6E] transition-colors"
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

                    {/* Chevron — h-4 w-4 to match FormCombobox's rendered size */}
                    <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </div>
                </PopoverTrigger>

                <PopoverContent
                  className="p-0 overflow-hidden"
                  style={{
                    width: width
                      ? `${width}px`
                      : "var(--radix-popover-trigger-width)",
                  }}
                  onWheel={(e) => e.stopPropagation()}
                >
                  {/* Search */}
                  <div className="p-2 border-b border-gray-100">
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        autoFocus
                        type="text"
                        className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
                      <div className="px-2 pt-2 pb-1 border-b border-gray-100">
                        <div
                          className="flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer hover:bg-accent select-none"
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
                    className="max-h-48 overflow-y-auto p-1"
                    onWheel={(e) => e.stopPropagation()}
                  >
                    {selectLabel && (
                      <div className="px-2 py-1.5 text-sm font-semibold text-gray-900">
                        {selectLabel}
                      </div>
                    )}

                    {filteredOptions.length === 0 ? (
                      <div className="px-2 py-3 text-sm text-gray-500 text-center">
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
                            className={`relative flex cursor-pointer select-none rounded-sm px-2 py-2 text-sm transition-colors 
        hover:bg-accent hover:text-accent-foreground 
        ${isSelected ? "bg-blue-50 text-primary" : ""} 
        ${isDisabledOption ? "opacity-50 cursor-not-allowed" : ""}`}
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
                              className={`flex items-start w-full ${
                                showCheckbox ? "gap-3" : ""
                              }`}
                            >
                              {/* Checkbox */}
                              {showCheckbox && (
                                <CheckboxIcon checked={isSelected} />
                              )}

                              {/* Label (WRAP FIX) */}
                              <span className="flex-1 break-words whitespace-normal leading-snug">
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
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
};

export default FormMultiSelectInput;
