import { useEffect, useId, useState, type FormEvent } from "react";

import { COUNTRIES, MAX_NAME_LENGTH } from "@/lib/game-data";

const PROFILE_KEY = "pqd:perfil";

export type Profile = { name: string; country: string };

/** Name and country, remembered on this device for the next room. */
export function ProfileForm({
  submitLabel,
  busy,
  onSubmit,
}: {
  submitLabel: string;
  busy: boolean;
  onSubmit: (profile: Profile) => void;
}) {
  const nameId = useId();
  const countryId = useId();
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(PROFILE_KEY) ?? "null");
      if (saved && typeof saved === "object") {
        if ("name" in saved && typeof saved.name === "string") setName(saved.name);
        if ("country" in saved && typeof saved.country === "string") setCountry(saved.country);
      }
    } catch {
      // Nothing remembered.
    }
  }, []);

  const cleanName = name.trim();
  const nameError = touched && !cleanName ? "Escribe tu nombre." : null;
  const countryError = touched && !country ? "Elige tu país." : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!cleanName || !country) return;
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: cleanName, country }));
    } catch {
      // Not remembered, still playable.
    }
    onSubmit({ name: cleanName, country });
  };

  const field =
    "h-14 w-full rounded-md border-2 border-ink bg-bone px-4 text-[18px] font-bold text-ink placeholder:font-normal placeholder:text-ink/50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-hi-vis";

  return (
    <form onSubmit={submit} noValidate className="flex w-full max-w-md flex-col gap-5 text-left">
      <div className="flex flex-col gap-2">
        <label htmlFor={nameId} className="mono-label text-bone">
          Tu nombre
        </label>
        <input
          id={nameId}
          className={field}
          value={name}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="nickname"
          placeholder="Así te verán en el cursor"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${nameId}-error` : undefined}
          onChange={(e) => setName(e.target.value)}
        />
        {nameError ? (
          <p id={`${nameId}-error`} className="mono-label text-hi-vis">
            {nameError}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={countryId} className="mono-label text-bone">
          Tu país
        </label>
        <select
          id={countryId}
          className={field}
          value={country}
          aria-invalid={countryError ? true : undefined}
          aria-describedby={countryError ? `${countryId}-error` : undefined}
          onChange={(e) => setCountry(e.target.value)}
        >
          <option value="" disabled>
            ¿De dónde eres?
          </option>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.flag} {c.name}
            </option>
          ))}
        </select>
        {countryError ? (
          <p id={`${countryId}-error`} className="mono-label text-hi-vis">
            {countryError}
          </p>
        ) : null}
      </div>
      <button type="submit" className="btn-pill mt-2 self-start" disabled={busy}>
        {busy ? "Un momento…" : submitLabel}
      </button>
    </form>
  );
}
