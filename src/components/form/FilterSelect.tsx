"use client";

import { Check, ChevronDown, X } from "lucide-react";
import {
  Dispatch,
  SetStateAction,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Button } from "../ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

const emptySubscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

interface FilterOption {
  label: string;
  value: string;
}

interface FilterSelectProps {
  placeholder: string;
  options?: FilterOption[];
  value?: string;
  onChange?: (value: string) => void;
  setSearch?: Dispatch<SetStateAction<string>>;
  /** When set, renders the "LABEL: VALUE" pill style (name shown inside the filter). */
  label?: string;
  /** Show the search box inside the dropdown. Turn off for short lists. */
  searchable?: boolean;
  /** id for the trigger button, so a <Label htmlFor> can point at it. */
  id?: string;
  /** Smaller trigger (h-9, 13px text) that matches compact form inputs. */
  compact?: boolean;
}

export const FilterSelect = ({
  placeholder,
  options = [],
  value,
  onChange,
  setSearch,
  label,
  searchable = true,
  id,
  compact = false,
}: FilterSelectProps) => {
  const [open, setOpen] = useState(false);
  const mounted = useIsClient();
  const [width, setWidth] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const isLabeled = !!label;

  // Track the trigger width, including on window resize / device rotation,
  // so the dropdown always matches the trigger on every screen size.
  useLayoutEffect(() => {
    const el = buttonRef.current;
    if (!el) return;
    const update = () => setWidth(el.offsetWidth);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mounted, isLabeled, value, label]);

  const displayLabel = options.find((opt) => opt.value === value)?.label;

  const clearSelection = () => onChange?.("");

  const triggerButton = isLabeled ? (
    // ── Labeled pill:  FILTER BY: QUOTES  ⌄ ─────────────────────────────
    <Button
      ref={buttonRef}
      id={id}
      type="button"
      variant="outline"
      role="combobox"
      aria-expanded={open}
      className="inline-flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-4 font-normal shadow-sm transition-colors hover:bg-gray-50 sm:w-auto"
    >
      <span className="flex min-w-0 items-center gap-1.5 text-[12px] uppercase tracking-wide sm:text-[13px]">
        <span className="whitespace-nowrap text-gray-500">{label}:</span>
        <span className="truncate font-semibold text-black">
          {displayLabel || placeholder}
        </span>
      </span>
      <ChevronDown className="h-4 w-4 shrink-0 text-black" />
    </Button>
  ) : (
    // ── Full-width style (compact or default) ───────────────────────────
    <Button
      ref={buttonRef}
      id={id}
      type="button"
      variant="outline"
      role="combobox"
      aria-expanded={open}
      className={
        compact
          ? "flex h-9 w-full min-w-0 items-center justify-between rounded-lg border border-[#D5D5D5] bg-white px-3 font-normal shadow-none transition-colors hover:bg-white focus-visible:border-primary"
          : "flex h-10 w-full min-w-0 items-center justify-between rounded-md border border-gray-200 bg-white p-3 text-sm font-normal shadow-sm transition-all duration-200 hover:bg-gray-50 sm:p-4 md:p-5"
      }
    >
      <span
        className={`min-w-0 flex-1 truncate text-left ${
          compact
            ? displayLabel
              ? "text-[13px] text-black"
              : "text-[13px] text-[#848484]"
            : displayLabel
              ? "text-gray-700"
              : "text-base font-normal text-[#BCBCBC]"
        }`}
      >
        {displayLabel || placeholder}
      </span>

      <span className="ml-2 flex shrink-0 items-center gap-0.5">
        {value && displayLabel && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear selection"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              clearSelection();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
                e.preventDefault();
                clearSelection();
              }
            }}
            className="cursor-pointer rounded-full p-1 text-[#848484] transition-colors hover:bg-zinc-200 hover:text-black"
          >
            <X className="size-3.5" />
          </span>
        )}
        <ChevronDown
          className={`opacity-50 transition-transform ${
            compact ? "size-4" : "h-6 w-6"
          } ${open ? "rotate-180" : ""}`}
        />
      </span>
    </Button>
  );

  if (!mounted) {
    return triggerButton;
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setSearch?.("");
        setOpen(next);
      }}
    >
      <PopoverTrigger render={triggerButton} />
      <PopoverContent
        className="p-0"
        align="start"
        sideOffset={4}
        // Never wider than the screen on phones
        style={{ width: `min(${Math.max(width, 200)}px, calc(100vw - 24px))` }}
      >
        <Command shouldFilter={!setSearch}>
          {searchable && (
            <CommandInput
              placeholder="Search..."
              // 16px on mobile stops iOS Safari from zooming in on focus
              className="text-base sm:text-sm"
              onValueChange={(search: string) => setSearch?.(search)}
            />
          )}
          <CommandList className="max-h-[min(300px,45vh)] overflow-y-auto overscroll-contain">
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup>
              {options.map((opt, index) => (
                <CommandItem
                  key={`${opt.value}-${index}`}
                  value={`${opt.value}-${index}`}
                  keywords={[opt.label]}
                  onSelect={() => {
                    onChange?.(opt.value);
                    setOpen(false);
                    setSearch?.("");
                  }}
                  className={`flex cursor-pointer items-center gap-2 px-2 py-2.5 text-[13px] sm:py-2 ${
                    opt.value === value ? "bg-primary text-white" : ""
                  }`}
                >
                  <Check
                    className="h-4 w-4 shrink-0"
                    style={{
                      visibility: opt.value === value ? "visible" : "hidden",
                    }}
                  />
                  <span className="truncate">{opt.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};