"use client";

import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

type JalaliDatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  maxDate?: string;
  inputClass?: string;
  placeholder?: string;
};

export default function JalaliDatePicker({
  value,
  onChange,
  maxDate,
  inputClass = "jalali-date-input",
  placeholder = "انتخاب تاریخ شمسی",
}: JalaliDatePickerProps) {
  return (
    <DatePicker
      calendar={persian}
      locale={persian_fa}
      value={value}
      maxDate={maxDate}
      format="YYYY-MM-DD"
      inputClass={inputClass}
      calendarPosition="bottom-center"
      editable={false}
      portal
      zIndex={1500}
      placeholder={placeholder}
      onChange={date => onChange(date ? date.format("YYYY-MM-DD") : "")}
    />
  );
}
