"use client"


import { generateYearRange } from "@/src/lib/date-utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"



interface YearSelectorProps {
  value: number
  onChange: (year: number) => void
  minYear?: number
  maxYear?: number
  disabled?: boolean
}

export function YearSelector({ value, onChange, minYear, maxYear, disabled }: YearSelectorProps) {
  const years = generateYearRange(minYear, maxYear)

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
      <SelectTrigger className="w-[85px] sm:w-[90px] h-8 sm:h-10 text-xs sm:text-sm min-w-0 px-2 sm:px-3">
        <SelectValue placeholder="Year" />
      </SelectTrigger>
      <SelectContent className="max-h-[200px] max-w-[180px]">
        {years.map((year) => (
          <SelectItem key={year} value={year.toString()}>
            {year}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
