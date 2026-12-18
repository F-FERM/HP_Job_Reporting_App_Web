"use client";
import { Country } from "country-state-city";
import { ChevronDown, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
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

interface CountryCode {
  isoCode: string;
  code: string;
  country: string;
}

interface PhoneNumberInputProps {
  name: string;
  description?: string;
  placeholder?: string;
  label?: string;
  required?: boolean;
  optional?: boolean;
  disabled?: boolean;
  onChange?: (phoneNumber: string, countryCode: string) => void;
  className?: string;
  value?: string;
  countryCode?: string;
  labelClassName?: string;
  onPaste?: (e: React.ClipboardEvent) => void;
  onCopy?: (e: React.ClipboardEvent) => void;
  readOnly?: boolean;
  defaultCountryCode?: string;
}

const countryCodes: CountryCode[] = Country.getAllCountries()
  .filter((c) => c.phonecode)
  .map((c) => ({
    isoCode: c.isoCode,
    // "+1-684" -> "+1684" so codes never wrap onto two lines
    code: `+${c.phonecode.replace(/^\+/, "").replace(/-/g, "")}`,
    country: c.name,
  }));

// Prefer a sensible country when several share a dial code
const PREFERRED_ISO: Record<string, string> = {
  "+971": "AE",
  "+91": "IN",
  "+1": "US",
  "+44": "GB",
  "+7": "RU",
  "+61": "AU",
};

const normalizeCode = (code: string) =>
  `+${code.replace(/^\+/, "").replace(/-/g, "")}`;

const findIsoForCode = (code: string) =>
  PREFERRED_ISO[normalizeCode(code)] ??
  countryCodes.find((c) => c.code === normalizeCode(code))?.isoCode ??
  "AE";

const isDesktop = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(min-width: 640px)").matches;

// Flag image (emoji flags show as letters like "AF" on Windows)
const Flag = ({ iso, className }: { iso: string; className?: string }) => (
  <img
    src={`https://flagcdn.com/w40/${iso.toLowerCase()}.png`}
    alt=""
    loading="lazy"
    width={20}
    height={15}
    className={cn(
      "h-[15px] w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-black/5",
      className,
    )}
  />
);

const FormPhoneNumberInput = ({
  name,
  description,
  placeholder = "enter the registered mobile number",
  label = "",
  className,
  onChange,
  disabled = false,
  required = false,
  optional = false,
  value,
  labelClassName = "",
  onPaste,
  onCopy,
  readOnly = false,
  defaultCountryCode,
}: PhoneNumberInputProps) => {
  const [selectedCountryCode, setSelectedCountryCode] = useState(
    normalizeCode(defaultCountryCode ?? "+971"),
  );
  const [selectedIso, setSelectedIso] = useState(() =>
    findIsoForCode(defaultCountryCode ?? "+971"),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);

  const triggerWrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (defaultCountryCode) {
      setSelectedCountryCode(normalizeCode(defaultCountryCode));
      setSelectedIso(findIsoForCode(defaultCountryCode));
    }
  }, [defaultCountryCode]);

  const closeDropdown = () => {
    setOpen(false);
    setSearchQuery("");
  };

  // Click / tap outside or Escape closes the dropdown
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        !triggerWrapRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        closeDropdown();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeDropdown();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  // Auto-focus search on larger screens only (avoids keyboard jump on phones)
  useEffect(() => {
    if (open && isDesktop()) {
      setTimeout(() => searchRef.current?.focus(), 0);
    }
  }, [open]);

  const query = searchQuery.trim().toLowerCase();
  const filteredCountries = countryCodes.filter(
    (c) =>
      c.country.toLowerCase().includes(query) ||
      c.code.includes(query) ||
      c.isoCode.toLowerCase() === query,
  );

  const handleCountrySelect = (country: CountryCode) => {
    setSelectedCountryCode(country.code);
    setSelectedIso(country.isoCode);
    closeDropdown();
    if (onChange) onChange(value || "", country.code);
  };

  const handlePhoneNumberChange = (phoneNumber: string) => {
    if (onChange) onChange(phoneNumber, selectedCountryCode);
  };

  return (
    <FormField
      name={name}
      render={({ field, fieldState }) => (
        <FormItem className="flex w-full max-w-[508px] min-h-[63px] flex-col gap-[10px] space-y-0">
          {label && (
            <FormLabel
              className={cn(
                "flex gap-1 font-poppins text-[12px] font-medium leading-[100%] tracking-[0%] text-black",
                labelClassName,
              )}
            >
              {label}
              {required && (
                <span className="text-[12px] font-medium text-red-500">*</span>
              )}
              {optional && !required && (
                <span className="text-[12px] font-medium text-black">
                  (Optional)
                </span>
              )}
            </FormLabel>
          )}

          {/* "relative" here: on mobile the dropdown spans this whole row */}
          <div className="relative flex w-full gap-2">
            {/* Trigger (positioned only on sm+, so mobile panel uses the row) */}
            <div
              ref={triggerWrapRef}
              className="w-[104px] shrink-0 sm:relative sm:w-[116px]"
            >
              <div className="relative">
                <Flag
                  iso={selectedIso}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                />
                <Input
                  ref={triggerRef}
                  type="text"
                  readOnly
                  disabled={disabled}
                  aria-haspopup="listbox"
                  aria-expanded={open}
                  aria-label="Country code"
                  aria-invalid={fieldState.invalid}
                  value={selectedCountryCode}
                  onClick={() => !disabled && setOpen((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (["Enter", " ", "ArrowDown"].includes(e.key)) {
                      e.preventDefault();
                      if (!disabled) setOpen(true);
                    }
                  }}
                  className="cursor-pointer select-none truncate pl-10 pr-7 text-base caret-transparent sm:text-sm"
                />
                <ChevronDown
                  className={cn(
                    "pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-transform",
                    open && "rotate-180",
                  )}
                />
              </div>
            </div>

            {open && (
              <div
                ref={panelRef}
                role="dialog"
                aria-label="Select country code"
                className={cn(
                  "absolute left-0 right-0 top-[calc(100%+4px)] z-50 flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-[#efefef] font-poppins shadow-lg",
                  // sm+: narrower dropdown under the code box
                  "sm:right-auto sm:w-72",
                )}
              >
                {/* Search */}
                <div className="relative bg-[#efefef] p-2">
                  <Search className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    ref={searchRef}
                    type="text"
                    placeholder="Search country or code"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-[#efefef] pl-9 text-base sm:text-sm"
                  />
                </div>

                {/* Country list */}
                <div
                  role="listbox"
                  className="max-h-[45vh] overflow-y-auto overscroll-contain bg-[#efefef] px-1 pb-1 sm:max-h-60"
                >
                  {filteredCountries.length > 0 ? (
                    filteredCountries.map((country) => {
                      const isSelected = selectedIso === country.isoCode;
                      return (
                        <button
                          key={country.isoCode}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleCountrySelect(country)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-md bg-[#efefef] px-3 py-2.5 text-left text-[13px] transition-colors hover:bg-zinc-100 focus-visible:bg-zinc-100 focus-visible:outline-none sm:py-2 sm:text-[12px]",
                            isSelected && "bg-zinc-100 font-medium",
                          )}
                        >
                          <Flag iso={country.isoCode} />
                          <span className="min-w-[52px] shrink-0 whitespace-nowrap text-zinc-500">
                            {country.code}
                          </span>
                          <span className="truncate text-black">
                            {country.country}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="py-6 text-center text-[12px] text-muted-foreground">
                      No country matches “{searchQuery}”
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Phone number input */}
            <div className="relative min-w-0 flex-1">
              <FormControl>
                <Input
                  {...field}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  required={required}
                  placeholder={placeholder}
                  readOnly={readOnly}
                  disabled={disabled}
                  maxLength={15}
                  value={value ?? field.value ?? ""}
                  onChange={(e) => {
                    const numericValue = e.target.value.replace(/\D/g, "");
                    field.onChange(numericValue);
                    handlePhoneNumberChange(numericValue);
                  }}
                  onPaste={(e) => onPaste?.(e)}
                  onCopy={(e) => onCopy?.(e)}
                  className={cn("text-base sm:text-sm", className)}
                />
              </FormControl>
            </div>
          </div>

          {description && <FormDescription>{description}</FormDescription>}
          <FormMessage className="text-[12px]" />
        </FormItem>
      )}
    />
  );
};

export default FormPhoneNumberInput;