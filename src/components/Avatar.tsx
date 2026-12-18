import { getAvatarPalette, getInitials } from "@/lib/format";

interface AvatarProps {
  name: string;
  size?: "sm" | "md";
}

export function Avatar({ name, size = "md" }: AvatarProps) {
  const palette = getAvatarPalette(name);
  const initials = getInitials(name);
  const sizeClasses = size === "sm" ? "h-8 w-8 text-xs" : "h-10 w-10 text-xs";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${sizeClasses}`}
      style={{ backgroundColor: palette.bg, color: palette.fg }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

