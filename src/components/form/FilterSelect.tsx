import { Check, ChevronDown, X } from "lucide-react";
import {
  Dispatch,
  SetStateAction,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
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


interface FilterOption {
  label: string;
  value: string;
}

export const FilterSelect = ({
  placeholder,
  options = [],
  value,
  onChange,
  setSearch,
  label,
  searchable = true,
}: {
  placeholder: string;
  options?: FilterOption[];
  value?: string;
  onChange?: (value: string) => void;
  setSearch?: Dispatch<SetStateAction<string>>;
  /** When set, renders the "LABEL: VALUE" pill style (name shown inside the filter). */
  label?: string;
  /** Show the search box inside the dropdown. Turn off for short lists. */
  searchable?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [width, setWidth] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const isLabeled = !!label;

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (buttonRef.current) {
      setWidth(buttonRef.current.offsetWidth);
    }
  }, [value, label]);

  const displayLabel = options.find((opt) => opt.value === value)?.label;

  const triggerButton = isLabeled ? (
    // ── Labeled pill:  FILTER BY: QUOTES  ⌄ ─────────────────────────────
    <Button
      ref={buttonRef}
      variant="outline"
      role="combobox"
      aria-expanded={open}
      className="w-full sm:w-auto h-10 inline-flex items-center justify-between gap-2
      bg-white px-4 rounded-lg border border-gray-300 shadow-sm font-normal
      transition-colors hover:bg-gray-50"
    >
      <span className="flex items-center gap-1.5 min-w-0 text-[12px] sm:text-[13px] uppercase tracking-wide">
        <span className="text-gray-500 whitespace-nowrap">{label}:</span>
        <span className="font-semibold text-black truncate">
          {displayLabel || placeholder}
        </span>
      </span>
      <ChevronDown className="h-4 w-4 shrink-0 text-black" />
    </Button>
  ) : (
    // ── Original full-width style ───────────────────────────────────────
    <Button
      ref={buttonRef}
      variant="outline"
      role="combobox"
      aria-expanded={open}
      className="w-full h-10 flex justify-between items-center bg-white p-3 sm:p-4 md:p-5 text-sm
      border border-gray-200 rounded-md font-normal
      transition-all duration-200 hover:bg-gray-50 shadow-sm placeholder:text-base placeholder:font-normal placeholder:text-[#BCBCBC]"
    >
      <span
        className={`truncate flex-1 text-left ${
          displayLabel ? "text-gray-700" : "text-[#BCBCBC] text-base font-normal"
        }`}
      >
        {displayLabel || placeholder}
      </span>

      <div className="flex items-center ml-2 shrink-0">
        {value && displayLabel && (
          <span
            role="button"
            tabIndex={0}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onChange?.("");
            }}
            className="p-0.5 rounded-full hover:bg-gray-200 opacity-50 hover:opacity-100 transition-opacity cursor-pointer"
            aria-label="Clear selection"
          >
            <X className="h-4 w-4" />
          </span>
        )}
        <ChevronDown className="h-6 w-6 opacity-50" />
      </div>
    </Button>
  );

  if (!mounted) {
    return triggerButton;
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setSearch?.("");
        setOpen(next);
      }}
    >
      <PopoverTrigger >{triggerButton}</PopoverTrigger>
      <PopoverContent
        className="p-0"
        align="start"
        style={{ width: `${Math.max(width, 200)}px` }}
      >
        <Command>
          {searchable && (
            <CommandInput
              placeholder="Search..."
              onValueChange={(search: string) => setSearch?.(search)}
            />
          )}
          <CommandList className="max-h-[300px] overflow-y-auto">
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
                  className={`cursor-pointer flex items-center gap-2 p-2 ${
                    opt.value === value ? "bg-primary text-white" : ""
                  }`}
                >
                  <Check
                    className="mr-2 h-4 w-4"
                    style={{
                      visibility: opt.value === value ? "visible" : "hidden",
                    }}
                  />
                  {opt.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};