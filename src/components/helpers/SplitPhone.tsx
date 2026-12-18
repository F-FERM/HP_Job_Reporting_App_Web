import { Country } from "country-state-city";
import { DEFAULT_COUNTRY_CODE } from "../customer/AddCustomerDialogue";

const KNOWN_DIAL_CODES = Array.from(
  new Set(
    Country.getAllCountries()
      .filter((c) => c.phonecode)
      .map((c) => `+${c.phonecode.replace(/^\+/, "").replace(/-/g, "")}`),
  ),
).sort((a, b) => b.length - a.length);

export const buildPhone = (countryCode: string, phone: string) =>
  `${countryCode}${phone.replace(/\D/g, "")}`;

export const splitPhone = (full: string) => {
  const value = (full ?? "").trim();
  if (!value.startsWith("+")) {
    return { countryCode: DEFAULT_COUNTRY_CODE, phone: value };
  }
  if (value.startsWith(DEFAULT_COUNTRY_CODE)) {
    return { countryCode: DEFAULT_COUNTRY_CODE, phone: value.slice(DEFAULT_COUNTRY_CODE.length) };
  }
  const matchedCode = KNOWN_DIAL_CODES.find((code) => value.startsWith(code));
  if (matchedCode) {
    return { countryCode: matchedCode, phone: value.slice(matchedCode.length) };
  }
  const m = value.match(/^(\+\d{1,3})(\d+)$/);
  return m
    ? { countryCode: m[1], phone: m[2] }
    : { countryCode: DEFAULT_COUNTRY_CODE, phone: value };
};