"use client"



import { cn } from "@/lib/utils"
import { Button } from "../ui/button"
import { DAYS, getDaysInMonth, getFirstDayOfMonth, isSameDay, isToday } from "@/src/lib/date-utils"

interface CalendarGridProps {
  year: number
  month: number
  selectedDate?: Date
  onDateSelect: (date: Date) => void
  minDate?: Date
  maxDate?: Date
  disabled?: boolean
}

export function CalendarGrid({
  year,
  month,
  selectedDate,
  onDateSelect,
  minDate,
  maxDate,
  disabled,
}: CalendarGridProps) {
  const daysInMonth = getDaysInMonth(year, month)
  const firstDayOfMonth = getFirstDayOfMonth(year, month)

  const days = []

  // Empty cells for days before the first day of the month
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(<div key={`empty-${i}`} className="p-2" />)
  }

  // Days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day)
    const isSelected = selectedDate && isSameDay(date, selectedDate)
    const isTodayDate = isToday(date)
    const minDateNoTime = minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()) : undefined;
    const maxDateNoTime = maxDate ? new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate(), 23, 59, 59, 999) : undefined;
    const isDisabled = disabled || (minDateNoTime && date < minDateNoTime) || (maxDateNoTime && date > maxDateNoTime)

    days.push(
      <Button
        key={day}
        variant={isSelected ? "default" : "ghost"}
        size="sm"
        className={cn(
          "h-7 w-7 sm:h-9 sm:w-9 text-[11px] sm:text-sm p-0 font-normal",
          isTodayDate && !isSelected && "bg-accent text-accent-foreground",
          isSelected && "bg-primary text-primary-foreground hover:bg-primary/90",
          isDisabled && "opacity-50 cursor-not-allowed",
        )}
        onClick={() => !isDisabled && onDateSelect(date)}
        disabled={isDisabled}
      >
        {day}
      </Button>,
    )
  }

  return (
    <div className="space-y-1 sm:space-y-3">
      {/* Day headers */}
      <div className="grid grid-cols-7 gap-0 sm:gap-1">
        {DAYS.map((day) => (
          <div key={day} className="h-7 w-7 sm:h-9 sm:w-9 flex items-center justify-center text-[11px] sm:text-sm font-medium text-muted-foreground">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-0 sm:gap-1">{days}</div>
    </div>
  )
}
