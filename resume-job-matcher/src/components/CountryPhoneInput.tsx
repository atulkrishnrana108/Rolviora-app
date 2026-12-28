"use client";
import { countryFlag, countryFromInternational, phoneCountries, type CountryCode } from "@/lib/phone-input";

export default function CountryPhoneInput({ country, number, onCountryChange, onNumberChange, disabled }: {
  country: CountryCode; number: string; onCountryChange: (country: CountryCode) => void;
  onNumberChange: (number: string) => void; disabled?: boolean;
}) {
  return <div className="space-y-3">
    <label className="block font-bold">Country or region
      <select className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal"
        autoComplete="tel-country-code" value={country} disabled={disabled} onChange={e => {
          onCountryChange(e.target.value as CountryCode);
          if (number.trim().startsWith("+")) onNumberChange("");
        }}>
        {phoneCountries.map(c => <option key={c.code} value={c.code}>{countryFlag(c.code)} {c.name} (+{c.dial})</option>)}
      </select>
    </label>
    <label className="block font-bold">Phone number
      <input type="tel" autoComplete="tel-national" inputMode="tel" required maxLength={32} disabled={disabled}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal"
        placeholder="Enter your phone number" value={number} onChange={e => {
          const value = e.target.value;
          const detected = countryFromInternational(value);
          if (detected) onCountryChange(detected);
          onNumberChange(value);
        }}/>
    </label>
    <p className="text-sm text-slate-600">Choose your country and enter your number. You can also paste a number starting with +.</p>
  </div>;
}
