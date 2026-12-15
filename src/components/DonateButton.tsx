import Link from "next/link";

export function DonateButton() {
  return (
    <Link
      href="/doar"
      className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-neutral-500 transition-colors hover:text-neutral-900"
    >
      <span aria-hidden="true">☕</span>
      <span className="hidden sm:inline">Apoiar</span>
      <span className="sm:hidden">Doar</span>
    </Link>
  );
}
