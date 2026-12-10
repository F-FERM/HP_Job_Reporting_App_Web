"use client";
import { Dispatch, SetStateAction, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { cn } from "@/src/lib/utils";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";
import { Input } from "../ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command";

export interface selectType {
  label: string;
  value: string;
}

interface FormComboboxProps {
  name: string;
  description?: string;
  placeholder: string;
  label?: string;
  valueLabel?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  options: selectType[];
  labelClassName?: string;
  value?: string;
  onChange?: (value: string) => void;
  labelInline?: boolean;
  labelInlineGap?: string;
  readonly?: boolean;
  optional?: boolean;
  setSearch?: Dispatch<SetStateAction<string>>;
  displayValueOnly?: boolean;
  searchable?: boolean;
  onAdd?: () => void;
  addButtonClassName?: string;
}

const FormCombobox = ({
  name,
  description,
  placeholder,
  label,
  className,
  disabled = false,
  required = false,
  options,
  valueLabel,
  labelClassName,
  value,
  onChange,
  labelInline = false,
  labelInlineGap,
  readonly,
  optional,
  setSearch,
  displayValueOnly = false,
  searchable = true,
  onAdd,
  addButtonClassName,
}: FormComboboxProps) => {
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [selectedOption, setSelectedOption] = useState<selectType | null>(null);

  // Keep the dropdown exactly as wide as the trigger on every screen size
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setWidth(el.offsetWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleOpenChange = (next: boolean) => {
    if (next && (disabled || readonly)) return;
    if (next) setSearch?.("");
    setOpen(next);
  };

  const hasOptions = !!options?.length;

  return (
    <FormField
      name={name}
      render={({ field }) => {
        const currentValue = value || field.value || "";

        const getDisplayValue = () => {
          if (!currentValue) return "";
          if (selectedOption && selectedOption.value === currentValue) {
            return displayValueOnly ? currentValue : selectedOption.label;
          }
          const found = options.find((o) => o.value === currentValue);
          if (!found) return valueLabel || "";
          return displayValueOnly ? currentValue : found.label;
        };

        const displayValue = getDisplayValue();

        // Same label styling as FormInput
        const labelContent = (
          <>
            {label}
            {required && (
              <span className="text-[12px] font-medium text-red-500">*</span>
            )}
            {optional && !required && (
              <span className="text-[12px] font-medium text-black">
                (Optional)
              </span>
            )}
          </>
        );
        const labelClasses = cn(
          "flex gap-1 font-poppins text-[12px] font-medium leading-[100%] tracking-[0%] text-black",
          labelClassName,
        );

        const combobox = (
          // items-stretch: the + button always matches the input height
          <div className="flex w-full min-w-0 items-stretch gap-2">
            <div ref={wrapRef} className="relative min-w-0 flex-1">
              <Popover open={open} onOpenChange={handleOpenChange}>
                <PopoverTrigger
                  disabled={disabled}
                  nativeButton={false}
                  render={(props) => (
                    <FormControl>
                      {/* The trigger IS the shared <Input>, so its background,
                          border, height, radius and focus ring always match FormInput */}
                      <Input
                        {...props}
                        type="text"
                        role="combobox"
                        readOnly
                        disabled={disabled}
                        aria-expanded={open}
                        aria-haspopup="listbox"
                        title={displayValue || undefined}
                        value={displayValue}
                        placeholder={
                          hasOptions ? placeholder : "No options available"
                        }
                        className={cn(
                          "cursor-pointer select-none truncate pr-9 caret-transparent",
                          // 16px on phones stops iOS from zooming in on tap
                          "text-base sm:text-sm",
                          (disabled || readonly) && "cursor-not-allowed",
                          className,
                        )}
                      />
                    </FormControl>
                  )}
                />
                <ChevronDown
                  className={cn(
                    "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-transform",
                    open && "rotate-180",
                  )}
                />

                {!readonly && (
                  <PopoverContent
                    align="start"
                    sideOffset={4}
                    
                    className="max-w-[calc(100vw-1rem)] overflow-hidden rounded-lg border border-zinc-200 bg-[#efefef] p-0 shadow-lg"
                    style={{ width: width ? `${width}px` : undefined }}
                    onWheel={(e) => e.stopPropagation()}
                  >
                    {/* If setSearch is passed, the parent filters (API),
                        so cmdk's local filtering is turned off */}
                    <Command
                      className="bg-[#efefef]"
                      shouldFilter={!setSearch}
                    >
                      {searchable && (
                        <CommandInput
                          placeholder="Search..."
                          className="font-poppins text-base sm:text-[12px]"
                          onValueChange={(s) => setSearch?.(s)}
                        />
                      )}
                      <CommandList
                        className="max-h-[min(300px,45dvh)] overflow-y-auto overscroll-contain p-1"
                        onWheel={(e) => e.stopPropagation()}
                      >
                        <CommandEmpty className="py-4 text-center font-poppins text-[12px] text-muted-foreground">
                          {hasOptions
                            ? "No results found."
                            : "No options available"}
                        </CommandEmpty>
                        <CommandGroup className="p-0">
                          {(options || [])
                            .filter((o) => o && o.value && o.label)
                            .map((option, index) => {
                              const isSelected = option.value === currentValue;
                              return (
                                <CommandItem
                                  key={`${option.value}-${index}`}
                                  value={`${option.value}-${index}`}
                                  keywords={[option.label]}
                                  disabled={disabled || readonly}
                                  onSelect={() => {
                                    setSelectedOption(option);
                                    field.onChange(option.value);
                                    onChange?.(option.value);
                                    setOpen(false);
                                    setSearch?.("");
                                  }}
                                  className={cn(
                                    // taller rows on phones = easier to tap
                                    "flex min-h-[40px] h-auto cursor-pointer select-none items-center justify-between gap-2 rounded-md px-3 py-2 sm:min-h-[32px] sm:py-1.5",
                                    "whitespace-normal break-words  font-poppins text-[13px] font-normal leading-[1.3] text-black sm:text-[12px]",
                                    "data-[selected=true]:bg-zinc-100 data-[selected=true]:text-black",
                                    isSelected && "bg-zinc-100 font-medium",
                                  )}
                                >
                                  <span className="min-w-0 flex-1">
                                    {option.label}
                                  </span>
                                  {isSelected && (
                                    <Check className="size-4 shrink-0 text-black" />
                                  )}
                                </CommandItem>
                              );
                            })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                )}
              </Popover>
            </div>

            {onAdd && (
              <button
                type="button"
                aria-label={`Add ${label ?? "option"}`}
                title={`Add ${label ?? "option"}`}
                disabled={disabled || readonly}
                onClick={onAdd}
                className={cn(
                  "flex shrink-0 items-center justify-center rounded-md border border-input bg-background text-black transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                  addButtonClassName ?? "aspect-square",
                )}
              >
                <Plus className="size-4" />
              </button>
            )}
          </div>
        );

        if (labelInline) {
          return (
            <FormItem
              // phones: label above the field; sm and up: label beside it
              className="flex w-full max-w-[508px] flex-col items-stretch space-y-0 sm:flex-row sm:items-center"
              style={{ gap: labelInlineGap ?? "10px" }}
            >
              {label && (
                <FormLabel className={cn("shrink-0", labelClasses)}>
                  {labelContent}
                </FormLabel>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                {combobox}
                <FormMessage className="text-[12px]" />
              </div>
            </FormItem>
          );
        }

        return (
          <FormItem className="flex min-h-[63px] w-full max-w-[508px] flex-col gap-[10px] space-y-0">
            {label && <FormLabel className={labelClasses}>{labelContent}</FormLabel>}
            {combobox}
            {description && <FormDescription>{description}</FormDescription>}
            <FormMessage className="text-[12px]" />
          </FormItem>
        );
      }}
    />
  );
};

export default FormCombobox;