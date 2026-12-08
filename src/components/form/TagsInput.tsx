import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { useFormContext } from "react-hook-form";

interface PositionTagInputProps {
  name: string;
  label?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  onInputChange?: (value: string) => void; 
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  required?: boolean;
  validate?: (value: string, currentTags: string[]) => string | undefined;
}

export default function PositionTagInput({
  name,
  label,
  value = [],
  onChange,
  onInputChange, 
  placeholder = "Enter position name",
  disabled = false,
  className = "",
  required,
  validate,
}: PositionTagInputProps) {
  const [inputVal, setInputVal] = useState("");
  const [inputError, setInputError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    formState: { errors },
  } = useFormContext();

  const rhfError = errors[name]?.message as string | undefined;
  const tags = Array.isArray(value) ? value : [];

  // ── Add tag with optional external validation ──────────────────
  const addTag = () => {
    const trimmed = inputVal.trim();

    if (!trimmed) return;

    if (validate) {
      const error = validate(trimmed, tags);
      if (error) {
        setInputError(error);
        return;
      }
    }

    setInputError("");
    onChange([...tags, trimmed]);
    setInputVal("");
    onInputChange?.(""); // ← notify parent: input is now cleared
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag();
    }
    if (e.key === "Backspace" && inputVal === "" && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  const removeTag = (idx: number) => {
    onChange(tags.filter((_, i) => i !== idx));
  };

  // ── Whichever error is active ──────────────────────────────────
  const displayError = inputError || rhfError;
  const hasError = !!displayError;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {/* Label */}
      {label && (
        <label
          htmlFor={name}
          className="flex text-base text-[#676767] font-normal mb-1"
        >
          {label}
          {required && (
            <span className="text-red-500 text-base font-medium ml-2">*</span>
          )}
        </label>
      )}

      {/* Input row */}
      <div
        className={`flex items-center gap-2 w-full border-2 rounded-md bg-[#F5F5F5] px-3 py-2 focus-within:ring-2 focus-within:ring-primary/20 transition-all duration-200
          ${hasError ? "border-red-500 focus-within:border-red-500" : "border-gray-200 focus-within:border-gray-400"}
          ${disabled ? "opacity-50 cursor-not-allowed" : ""}
        `}
      >
        <input
          ref={inputRef}
          id={name}
          name={name}
          type="text"
          value={inputVal}
          disabled={disabled}
          onChange={(e) => {
            const val = e.target.value;
            setInputVal(val);
            onInputChange?.(val); // ← notify parent on every keystroke
            if (inputError) setInputError(""); // clear on type
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 outline-none text-base font-normal placeholder:text-[#BCBCBC] placeholder:text-base placeholder:font-normal h-7 min-w-0  [&:-webkit-autofill]:![box-shadow:0_0_0px_1000px_#F5F5F5_inset] [&:-webkit-autofill]:[transition:background-color_5000s_ease-in-out_0s]"
        />
        <button
          type="button"
          disabled={disabled || inputVal.trim() === ""}
          onClick={addTag}
          className="flex items-center justify-center w-7 h-7 rounded-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0"
          aria-label="Add position"
        >
          <Plus size={25} />
        </button>
      </div>

      {/* Error message — input error takes priority over RHF error */}
      {displayError && (
        <p className="text-red-500 text-sm mt-0.5">{displayError}</p>
      )}

      {/* Badge list */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-1">
          {tags.map((tag, idx) => (
            <span
              key={tag + idx}
              className="inline-flex items-center gap-1 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium max-w-[200px]"
              title={tag}
            >
              <span className="truncate">{tag}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeTag(idx)}
                  className="text-primary/60 hover:text-primary focus:outline-none transition-colors"
                  aria-label={`Remove ${tag}`}
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
