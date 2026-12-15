import Link from "next/link";
import { GridBackdrop } from "@/components/GridBackdrop";
import { LogoMark } from "@/components/LogoMark";
import { btnPrimary, btnSecondary } from "@/lib/ui";

// O Next já injeta <meta name="robots" content="noindex"> em respostas 404.
export const metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <main className="relative isolate flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-16 text-center">
      <GridBackdrop />
      <div className="flex max-w-xl flex-col items-center">
        <Link href="/" aria-label="qrcode-sys, ir para o início" className="mb-8">
          <LogoMark size={40} />
        </Link>
        <p className="text-sm font-medium text-neutral-500">Erro 404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900">Página não encontrada</h1>
        <p className="mt-4 text-neutral-600">
          O endereço pode ter sido digitado errado ou a página não existe mais. Se você chegou aqui
          escaneando um QR code, ele pode ter sido excluído por quem o criou.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className={btnPrimary}
          >
            Ir para o início
          </Link>
          <Link
            href="/qr-code-pix"
            className={btnSecondary}
          >
            Gerar QR code Pix
          </Link>
        </div>
      </div>
    </main>
  );
}
