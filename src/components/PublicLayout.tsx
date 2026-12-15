import Link from "next/link";
import { DonateButton } from "@/components/DonateButton";
import { LogoMark } from "@/components/LogoMark";

// Estáticos de propósito (sem getServerSession): home e /qr-code-pix continuam
// geradas no build. Quem já está logado passa pelo /login e cai no dashboard.
// Página que já é dinâmica (ex.: /doar) pode informar `loggedIn`.

export function PublicHeader({ loggedIn = false }: { loggedIn?: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b border-neutral-200/80 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold tracking-tight text-neutral-900"
        >
          <LogoMark size={24} />
          qrcode-sys
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/qr-code-pix" className="text-neutral-600 hover:text-neutral-900">
            <span className="sm:hidden">Pix</span>
            <span className="hidden sm:inline">QR code Pix</span>
          </Link>
          <Link href="/qr-code-whatsapp" className="text-neutral-600 hover:text-neutral-900">
            <span className="sm:hidden">WhatsApp</span>
            <span className="hidden sm:inline">QR code WhatsApp</span>
          </Link>
          <Link
            href={loggedIn ? "/dashboard" : "/login"}
            className="rounded-xl bg-neutral-900 px-3.5 py-2 font-medium text-white shadow-sm transition hover:-translate-y-px hover:bg-neutral-800 hover:shadow-md"
          >
            {loggedIn ? "Seus QR codes" : "Entrar"}
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 px-4 py-8 text-sm text-neutral-600 sm:flex-row sm:justify-between">
        <Link href="/" className="flex items-center gap-2 font-medium text-neutral-900">
          <LogoMark size={20} />
          qrcode-sys
        </Link>
        <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2">
          <Link href="/" className="hover:text-neutral-900">
            Gerador de QR code
          </Link>
          <Link href="/qr-code-pix" className="hover:text-neutral-900">
            QR code Pix
          </Link>
          <Link href="/qr-code-whatsapp" className="hover:text-neutral-900">
            QR code WhatsApp
          </Link>
          <Link href="/politica-privacidade" className="hover:text-neutral-900">
            Política de Privacidade
          </Link>
          <Link href="/termos-uso" className="hover:text-neutral-900">
            Termos de Uso
          </Link>
        </nav>
        <DonateButton />
      </div>
    </footer>
  );
}
