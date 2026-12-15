/**
 * Grade que lembra os módulos de um QR, esmaecida nas bordas. O pai precisa
 * de `relative isolate` (o -z-10 fica atrás do conteúdo, mas dentro do pai).
 */
export function GridBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-neutral-200)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-neutral-200)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
    />
  );
}
