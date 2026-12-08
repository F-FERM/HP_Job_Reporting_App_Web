"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

interface UserGroupNameInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  required?: boolean;
  errorMessage?: string;
  containerClassName?: string;
  labelClassName?: string;
}

const UserGroupNameInput = forwardRef<HTMLInputElement, UserGroupNameInputProps>(
  (
    {
      label,
      required = false,
      errorMessage,
      containerClassName,
      labelClassName,
      className,
      placeholder = "Enter User Group Name",
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <div className={cn("flex flex-col gap-1.5", containerClassName)}>
        {label && (
          <label
            className={cn(
              "flex gap-1 text-base text-[#676767] font-normal",
              labelClassName
            )}
          >
            {label}
            {required && (
              <span className="text-red-500 text-base font-medium">*</span>
            )}
          </label>
        )}

        <input
          ref={ref}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            "h-[50px] w-full px-4 rounded-md border text-sm font-normal",
            "bg-white border-gray-200 text-[#111827]",
            "placeholder:text-[#9CA3AF] placeholder:text-[15px]",
            "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40",
            "disabled:bg-gray-100 disabled:border-gray-300 disabled:cursor-not-allowed",
            "transition-all duration-200",
            className
          )}
          {...props}
        />

        {errorMessage && (
          <p className="text-sm font-medium text-red-500">{errorMessage}</p>
        )}
      </div>
    );
  }
);

UserGroupNameInput.displayName = "UserGroupNameInput";

export default UserGroupNameInput;