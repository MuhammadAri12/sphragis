/**
 * Simbol Sphragis: cincin stempel tebal yang dikunci permata wajik.
 * Geometri berasal dari brand/src/build_logo.py. Varian "small" (celah lebih lebar) untuk ukuran di bawah 24 px.
 */
const PATHS = {
  regular: [
    "M205.82 65.2A100 100 0 1 0 205.82 190.8L174.39 159.36A56 56 0 1 1 174.39 96.64Z",
    "M206 82L252 128L206 174L160 128Z",
  ],
  small: [
    "M203.79 62.76A100 100 0 1 0 203.79 193.24L175.37 164.83A60 60 0 1 1 175.37 91.17Z",
    "M208 84L252 128L208 172L164 128Z",
  ],
} as const;

export function SphragisMark({
  size = 28,
  variant = size < 24 ? "small" : "regular",
  className,
  title,
}: {
  size?: number;
  variant?: keyof typeof PATHS;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="5.6 -6.4 268.8 268.8"
      width={size}
      height={size}
      className={className}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      {PATHS[variant].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
