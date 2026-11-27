import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

/** Switches between light and dark; remembers the choice on this device. */
export function ThemeToggle({ className, label }: { className?: string; label?: boolean }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try { localStorage.setItem("finesse-theme", next ? "dark" : "light"); } catch { /* storage blocked */ }
  }
  const Icon = dark ? Sun : Moon;
  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className={className ?? cn("flex size-10 items-center justify-center rounded-full hover:bg-muted")}>
      <Icon className="size-[18px]" />{label && (dark ? "Light mode" : "Dark mode")}
    </button>
  );
}
