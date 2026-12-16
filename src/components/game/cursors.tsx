// Named cursors, adapted from "User Cursor — Originkit": an arrow that tracks the pointer on a
// snappy spring and a name pill that trails on a lazier one, rocking with the movement.
import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

const SIZE = 31;
const LABEL_TILT = 25;
const PRESS_SCALE = 0.92;

export type CursorPos = { x: number; y: number; s: string };

/** Fan-out for remote cursor positions, kept outside React so moves do not re-render the room. */
export class CursorBus {
  last = new Map<string, CursorPos>();
  private listeners = new Set<(id: string, pos: CursorPos) => void>();

  emit(id: string, pos: CursorPos) {
    this.last.set(id, pos);
    for (const l of this.listeners) l(id, pos);
  }

  on(listener: (id: string, pos: CursorPos) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

type GlyphProps = {
  name: string;
  color: string;
  textColor: string;
  showLabel: boolean;
  visible: boolean;
  arrowX: MotionValue<number>;
  arrowY: MotionValue<number>;
  labelX: MotionValue<number>;
  labelY: MotionValue<number>;
  rotation: MotionValue<number>;
  scale: MotionValue<number>;
};

function CursorGlyph(p: GlyphProps) {
  const labelX = useTransform(p.labelX, (v) => v + SIZE * 0.9);
  const labelY = useTransform(p.labelY, (v) => v + SIZE * 0.2 + 6);
  const shown = p.visible ? 1 : 0;
  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-hidden="true">
      <motion.div
        className="absolute top-0 left-0 rounded-full border-2 border-ink font-sans font-bold whitespace-nowrap select-none"
        style={{
          x: labelX,
          y: labelY,
          rotate: p.rotation,
          scale: p.scale,
          background: p.color,
          color: p.textColor,
          padding: `${SIZE * 0.18}px ${SIZE * 0.36}px`,
          fontSize: Math.max(7, SIZE * 0.43),
          lineHeight: 1.1,
          opacity: p.showLabel ? shown : 0,
          transformOrigin: "0% 50%",
          transition: "opacity 140ms ease",
          willChange: "transform, opacity",
        }}
      >
        {p.name}
      </motion.div>
      <motion.div
        className="absolute top-0 left-0"
        style={{
          x: p.arrowX,
          y: p.arrowY,
          scale: p.scale,
          width: SIZE,
          height: SIZE,
          opacity: shown,
          transformOrigin: "0% 0%",
          transition: "opacity 140ms ease",
          willChange: "transform, opacity",
        }}
      >
        <svg
          width={SIZE}
          height={SIZE}
          viewBox="0 0 28 28"
          fill="none"
          className="block overflow-visible"
        >
          <path
            d="M5 3 L23 14 L14 16 L11 24 Z"
            style={{ fill: p.color, stroke: "var(--ink)" }}
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </svg>
      </motion.div>
    </div>
  );
}

function useCursorMotion(arrowStiffness: number, labelStiffness: number) {
  const x = useMotionValue(-9999);
  const y = useMotionValue(-9999);
  const arrowX = useSpring(x, { stiffness: arrowStiffness, damping: 32, mass: 0.6 });
  const arrowY = useSpring(y, { stiffness: arrowStiffness, damping: 32, mass: 0.6 });
  const labelX = useSpring(x, { stiffness: labelStiffness, damping: 26, mass: 0.7 });
  const labelY = useSpring(y, { stiffness: labelStiffness, damping: 26, mass: 0.7 });
  const tilt = useMotionValue(0);
  const rotation = useSpring(tilt, { stiffness: 200, damping: 24, mass: 0.6 });
  const scale = useMotionValue(1);
  const lastSample = useRef<{ x: number; y: number; t: number } | null>(null);

  const moveTo = (nx: number, ny: number, jump = false) => {
    const now = performance.now();
    const last = lastSample.current;
    if (last) {
      const dt = Math.max(1, now - last.t);
      const vx = ((nx - last.x) / dt) * 1000;
      const vy = ((ny - last.y) / dt) * 1000;
      const norm = Math.min(1, Math.hypot(vx, vy) / 1500);
      tilt.set(Math.sign(vx) * norm * LABEL_TILT);
    }
    lastSample.current = { x: nx, y: ny, t: now };
    x.set(nx);
    y.set(ny);
    if (jump) {
      arrowX.jump(nx);
      arrowY.jump(ny);
      labelX.jump(nx);
      labelY.jump(ny);
    }
  };

  const rest = () => {
    lastSample.current = null;
    tilt.set(0);
  };

  return { arrowX, arrowY, labelX, labelY, rotation, scale, moveTo, rest };
}

type CursorLook = { name: string; color: string; textColor: string; showLabel: boolean };

/** The visitor's own cursor: replaces the system one on mouse devices, absent on touch screens. */
export function SelfCursor(props: CursorLook) {
  const m = useCursorMotion(380, 220);
  const [fine, setFine] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(pointer: fine)");
    const sync = () => setFine(mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!fine) return;
    let first = true;
    const onMove = (e: MouseEvent) => {
      m.moveTo(e.clientX, e.clientY, first);
      first = false;
      setHovering(true);
    };
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);
    const onLeave = () => {
      setHovering(false);
      first = true;
      m.rest();
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.documentElement.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
    };
    // The motion values are stable for the life of the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fine]);

  useEffect(() => {
    const controls = animate(m.scale, pressed ? PRESS_SCALE : 1, {
      type: "spring",
      stiffness: 500,
      damping: 28,
      mass: 0.5,
    });
    return () => controls.stop();
  }, [pressed, m.scale]);

  if (!fine) return null;
  return <CursorGlyph {...props} {...m} visible={hovering} />;
}

function RemoteCursor({ id, bus, ...look }: CursorLook & { id: string; bus: CursorBus }) {
  // Softer springs than the local cursor: they smooth the ~10 positions per second we receive.
  const m = useCursorMotion(170, 120);

  useEffect(() => {
    let first = true;
    const place = (pos: CursorPos) => {
      m.moveTo(pos.x * window.innerWidth, pos.y * window.innerHeight, first);
      first = false;
    };
    const known = bus.last.get(id);
    if (known) place(known);
    return bus.on((from, pos) => {
      if (from === id) place(pos);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, bus]);

  return <CursorGlyph {...look} {...m} visible />;
}

export type RemotePlayer = CursorLook & { id: string };

/** Everyone else's cursor, shown once they have moved on the same screen as the visitor. */
export function RemoteCursors({
  players,
  bus,
  screen,
}: {
  players: RemotePlayer[];
  bus: CursorBus;
  screen: string;
}) {
  const [screens, setScreens] = useState<Record<string, string>>({});

  useEffect(() => {
    const initial: Record<string, string> = {};
    for (const [id, pos] of bus.last) initial[id] = pos.s;
    setScreens(initial);
    return bus.on((id, pos) => {
      setScreens((prev) => (prev[id] === pos.s ? prev : { ...prev, [id]: pos.s }));
    });
  }, [bus]);

  return (
    <>
      {players
        .filter((p) => screens[p.id] === screen)
        .map((p) => (
          <RemoteCursor key={p.id} bus={bus} {...p} />
        ))}
    </>
  );
}
