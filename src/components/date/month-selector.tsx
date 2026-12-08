"use client"


import { MONTHS } from "@/src/lib/date-utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"



interface MonthSelectorProps {
  value: number
  onChange: (month: number) => void
  disabled?: boolean
}

export function MonthSelector({ value, onChange, disabled }: MonthSelectorProps) {
  return (
    <Select
      value={value.toString()}
      onValueChange={(val) => {
        if (val !== null) {
          onChange(Number.parseInt(val, 10))
        }
      }}
      disabled={disabled}
    >
      <SelectTrigger className="w-[95px] sm:w-[110px] h-8 sm:h-10 text-xs sm:text-sm min-w-0 px-2 sm:px-3">
        <SelectValue placeholder="Month" />
      </SelectTrigger>
      <SelectContent className="max-w-[340px]">
        {MONTHS.map((month, index) => (
          <SelectItem key={index} value={index.toString()}>
            {month}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
