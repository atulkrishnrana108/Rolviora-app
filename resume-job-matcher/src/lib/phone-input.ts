import { getCountries, getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";

export type { CountryCode };
export { getCountryCallingCode };
const names = new Intl.DisplayNames(["en"], { type: "region" });
export const phoneCountries = getCountries().map(code => ({
  code, name: names.of(code) || code, dial: getCountryCallingCode(code)
})).sort((a, b) => a.code === "IN" ? -1 : b.code === "IN" ? 1 : a.name.localeCompare(b.name, "en"));

export function countryFlag(code: CountryCode) {
  return String.fromCodePoint(...code.toUpperCase().split("").map(c => 0x1f1e6 + c.charCodeAt(0) - 65));
}
export function phoneFromInput(value: string, country: CountryCode) {
  const input = value.trim();
  if (!input || !/^[+\d\s().-]+$/.test(input)) return null;
  const parsed = parsePhoneNumberFromString(input, { defaultCountry: country, extract: false });
  if (!parsed || parsed.ext || !parsed.isPossible()) return null;
  if (parsed.countryCallingCode !== getCountryCallingCode(country)) return null;
  return parsed.number;
}
export function countryFromInternational(value: string): CountryCode | undefined {
  if (!value.trim().startsWith("+")) return undefined;
  const parsed = parsePhoneNumberFromString(value.trim(), { extract: false });
  return parsed?.isPossible() ? parsed.country : undefined;
}
