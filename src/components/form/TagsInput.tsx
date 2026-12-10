"use client";
import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { cn } from "@/src/lib/utils";
import { Input } from "../ui/input";

interface PositionTagInputProps {
  name: string;
  label?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  onInputChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
  required?: boolean;
  optional?: boolean;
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
  labelClassName = "",
  required,
  optional,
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
    onInputChange?.("");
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

  const displayError = inputError || rhfError;
  const hasError = !!displayError;
  const errorId = `${name}-error`;

  return (
    // Same outer layout as FormInput's FormItem
    <div
      className={cn(
        "flex w-full max-w-[508px] min-h-[63px] flex-col gap-[10px]",
        className,
      )}
    >
      {/* Label — same classes as FormInput */}
      {label && (
        <label
          htmlFor={name}
          className={cn(
            "flex gap-1 font-poppins text-[12px] font-medium leading-[100%] tracking-[0%] text-black",
            hasError && "text-red-500",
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
        </label>
      )}

      {/* Input row: shared <Input> + square add button */}
      <div className="flex w-full min-w-0 items-stretch gap-2">
        <div className="min-w-0 flex-1">
          <Input
            ref={inputRef}
            id={name}
            name={name}
            type="text"
            enterKeyHint="done"
            autoComplete="off"
            value={inputVal}
            disabled={disabled}
            aria-invalid={hasError}
            aria-describedby={hasError ? errorId : undefined}
            onChange={(e) => {
              const val = e.target.value;
              setInputVal(val);
              onInputChange?.(val);
              if (inputError) setInputError("");
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            // 16px on phones stops iOS from zooming in on tap
            className="text-base sm:text-sm"
          />
        </div>

        <button
          type="button"
          disabled={disabled || inputVal.trim() === ""}
          onClick={addTag}
          aria-label="Add position"
          title="Add position"
          // aspect-square + stretch = same height as the input, square shape
          className="flex aspect-square shrink-0 items-center justify-center rounded-md border border-input bg-background text-black transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="size-4" />
        </button>
      </div>

      {/* Error — input error takes priority over RHF error */}
      {displayError && (
        <p id={errorId} className="text-[12px] font-medium text-red-500">
          {displayError}
        </p>
      )}

      {/* Tags */}
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Added positions">
          {tags.map((tag, idx) => (
            <li
              key={tag + idx}
              title={tag}
              className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-full border border-zinc-200 bg-zinc-100 py-1 pl-3 pr-1.5 font-poppins text-[12px] font-medium text-black sm:max-w-[220px]"
            >
              <span className="min-w-0 truncate">{tag}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeTag(idx)}
                  aria-label={`Remove ${tag}`}
                  // larger hit area on phones without making the chip bigger
                  className="-my-1 flex size-6 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-5"
                >
                  <X className="size-3.5 sm:size-3" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}