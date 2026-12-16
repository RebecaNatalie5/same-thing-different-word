import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";

import { getCountry, getCursorColor } from "@/lib/game-data";
import { itemImage } from "@/lib/item-images";
import { cn } from "@/lib/utils";

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn(
        "display text-[18px] text-hi-vis normal-case focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone sm:text-[26px]",
        className,
      )}
    >
      ¡Pero qué dices!
    </Link>
  );
}

export function Flag({ country }: { country: string }) {
  const c = getCountry(country);
  return (
    <span role="img" aria-label={c.name} title={c.name} className="text-[1.15em] leading-none">
      {c.flag}
    </span>
  );
}

/** A player's name on their own cursor colour. */
export function NameTag({
  name,
  color,
  country,
  className,
  children,
}: {
  name: string;
  color: string;
  country?: string;
  className?: string;
  children?: ReactNode;
}) {
  const look = getCursorColor(color);
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1 text-[14px] leading-tight font-bold",
        className,
      )}
      style={{ background: look.bg, color: look.fg }}
    >
      {country ? <Flag country={country} /> : null}
      <span className="truncate">{name}</span>
      {children}
    </span>
  );
}

/** The photo of the thing to name. The alt text never gives the answer away. */
export function ItemPhoto({
  itemId,
  className,
  eager,
}: {
  itemId: string | null | undefined;
  className?: string;
  eager?: boolean;
}) {
  const src = itemImage(itemId);
  return (
    <div
      className={cn(
        "aspect-square overflow-hidden rounded-md border-2 border-ink bg-bone",
        className,
      )}
    >
      {src ? (
        <img
          src={src}
          alt="La cosa que hay que nombrar"
          width={900}
          height={900}
          {...(eager ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
          className="size-full object-cover"
        />
      ) : null}
    </div>
  );
}

/** Screen headline: one loud poster line per screen. */
export function Headline({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h1 className={cn("display text-[clamp(40px,8.5vw,128px)] text-hi-vis", className)}>
      {children}
    </h1>
  );
}

/** Current time on the server's clock, ticking, so timed screens agree across devices. */
export function useServerNow(offset: number, everyMs = 250): number {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    setNow(Date.now() + offset);
    const id = window.setInterval(() => setNow(Date.now() + offset), everyMs);
    return () => window.clearInterval(id);
  }, [offset, everyMs]);
  return now;
}
