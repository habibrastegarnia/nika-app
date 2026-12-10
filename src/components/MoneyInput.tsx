"use client";

import type { InputHTMLAttributes } from "react";

type MoneyInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  value: string;
  onChange: (rawDigits: string) => void;
};

const toAsciiDigits = (value: string) =>
  value.replace(/[۰-۹٠-٩]/g, digit => {
    const persian = "۰۱۲۳۴۵۶۷۸۹";
    const arabic = "٠١٢٣٤٥٦٧٨٩";
    const index = persian.indexOf(digit);
    return String(index >= 0 ? index : arabic.indexOf(digit));
  });

const formatGrouped = (value: string) => {
  const digits = toAsciiDigits(value).replace(/\D/g, "");
  if (!digits) return "";
  try {
    return new Intl.NumberFormat("fa-IR").format(BigInt(digits));
  } catch {
    return digits;
  }
};

export default function MoneyInput({ value, onChange, ...props }: MoneyInputProps) {
  return (
    <input
      {...props}
      type="text"
      inputMode="numeric"
      dir="ltr"
      style={{ textAlign: "right", ...props.style }}
      value={formatGrouped(value)}
      onChange={event => onChange(toAsciiDigits(event.target.value).replace(/\D/g, ""))}
      autoComplete="off"
    />
  );
}
