interface IconProps {
  name: string;
  className?: string;
  size?: number;
}

/** Thin wrapper around Google's Material Symbols Outlined font. */
export function Icon({ name, className = '', size }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={size ? { fontSize: size } : undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
