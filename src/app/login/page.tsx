"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";

type ProviderId = "google" | "microsoft-entra-id";

// Só no navegador (localStorage), nunca vai ao servidor.
// shortcut: grava no clique, não no login concluído; se precisar de precisão, gravar a partir do callback jwt.
const LAST_PROVIDER_KEY = "qrcode-sys:last-provider";

// Códigos que o NextAuth manda em /login?error=... (pages.signIn/pages.error em src/lib/auth.ts).
const ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    "Este e-mail já tem conta aqui por outro provedor. Entre pelo mesmo que você usou da primeira vez.",
  AccessDenied:
    "Não foi possível entrar com essa conta. Confirme o e-mail dela no Google ou na Microsoft e tente de novo.",
};
const DEFAULT_ERROR = "Não foi possível entrar. Tente de novo.";

const noSubscribe = () => () => {};

function readLastProvider(): string | null {
  try {
    return localStorage.getItem(LAST_PROVIDER_KEY);
  } catch {
    return null; // armazenamento bloqueado: só fica sem a marcação
  }
}

function rememberProvider(id: ProviderId) {
  try {
    localStorage.setItem(LAST_PROVIDER_KEY, id);
  } catch {
    // idem: nunca impedir o login por causa da marcação
  }
}

export default function LoginPage() {
  const lastProvider = useSyncExternalStore(noSubscribe, readLastProvider, () => null);
  const errorCode = useSyncExternalStore(
    noSubscribe,
    () => new URLSearchParams(window.location.search).get("error"),
    () => null,
  );

  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-16">
      {/* Fundo: grade lembrando os módulos de um QR, esmaecida nas bordas. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-neutral-200)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-neutral-200)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]"
      />

      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mx-auto flex w-fit items-center gap-2.5 text-lg font-semibold tracking-tight text-neutral-900"
        >
          <LogoMark />
          qrcode-sys
        </Link>

        <div className="mt-8 rounded-2xl border border-neutral-200 bg-white/90 p-8 shadow-xl shadow-neutral-900/5 backdrop-blur-sm">
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">Entrar</h1>
          <p className="mt-1.5 text-sm text-neutral-600">
            Sem senha: use sua conta Google ou Microsoft para criar e gerenciar seus QR codes.
          </p>

          {errorCode && (
            <p
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
            >
              {ERROR_MESSAGES[errorCode] ?? DEFAULT_ERROR}
            </p>
          )}

          <div className="mt-6 space-y-3">
            <ProviderButton id="google" lastUsed={lastProvider === "google"} icon={<GoogleIcon />}>
              Continuar com Google
            </ProviderButton>
            <ProviderButton
              id="microsoft-entra-id"
              lastUsed={lastProvider === "microsoft-entra-id"}
              icon={<MicrosoftIcon />}
            >
              Continuar com Microsoft
            </ProviderButton>
          </div>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-neutral-500">
          Ao entrar, você concorda com os{" "}
          <Link href="/termos-uso" className="underline hover:text-neutral-900">
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link href="/politica-privacidade" className="underline hover:text-neutral-900">
            Política de Privacidade
          </Link>
          .
        </p>
        <p className="mt-3 text-center text-xs">
          <Link href="/" className="text-neutral-500 hover:text-neutral-900">
            ← Voltar para o início
          </Link>
        </p>
      </div>
    </main>
  );
}

function ProviderButton({
  id,
  lastUsed,
  icon,
  children,
}: {
  id: ProviderId;
  lastUsed: boolean;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        rememberProvider(id);
        signIn(id, { callbackUrl: "/dashboard" });
      }}
      className={`relative flex h-11 w-full items-center justify-center gap-3 rounded-xl border bg-white px-4 text-sm font-medium text-neutral-900 shadow-sm transition hover:-translate-y-px hover:bg-neutral-50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 ${
        lastUsed ? "border-neutral-900" : "border-neutral-200"
      }`}
    >
      {icon}
      {children}
      {lastUsed && (
        <span className="absolute -top-2.5 right-3 rounded-full bg-neutral-900 px-2 py-0.5 text-[11px] font-medium leading-4 text-white">
          <span className="sr-only">, </span>Último acesso
        </span>
      )}
    </button>
  );
}

/** Mesmo desenho do src/app/icon.svg. */
function LogoMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="9" fill="#171717" />
      {[
        [6, 6],
        [28, 6],
        [6, 28],
      ].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="14" height="14" fill="#fff" />
          <rect x={x + 2} y={y + 2} width="10" height="10" fill="#171717" />
          <rect x={x + 4} y={y + 4} width="6" height="6" fill="#fff" />
        </g>
      ))}
      <rect x="30" y="30" width="6" height="6" fill="#fff" />
    </svg>
  );
}

/** "G" oficial do Google (gstatic, logo_googleg_48dp), caminhos sem alteração. */
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 118 120" aria-hidden="true">
      <path fill="#4285F4" d="M117.6,61.3636364 C117.6,57.1090909 117.218182,53.0181818 116.509091,49.0909091 L60,49.0909091 L60,72.3 L92.2909091,72.3 C90.9,79.8 86.6727273,86.1545455 80.3181818,90.4090909 L80.3181818,105.463636 L99.7090909,105.463636 C111.054545,95.0181818 117.6,79.6363636 117.6,61.3636364 L117.6,61.3636364 Z" />
      <path fill="#34A853" d="M60,120 C76.2,120 89.7818182,114.627273 99.7090909,105.463636 L80.3181818,90.4090909 C74.9454545,94.0090909 68.0727273,96.1363636 60,96.1363636 C44.3727273,96.1363636 31.1454545,85.5818182 26.4272727,71.4 L6.38181818,71.4 L6.38181818,86.9454545 C16.2545455,106.554545 36.5454545,120 60,120 L60,120 Z" />
      <path fill="#FBBC05" d="M26.4272727,71.4 C25.2272727,67.8 24.5454545,63.9545455 24.5454545,60 C24.5454545,56.0454545 25.2272727,52.2 26.4272727,48.6 L26.4272727,33.0545455 L6.38181818,33.0545455 C2.31818182,41.1545455 0,50.3181818 0,60 C0,69.6818182 2.31818182,78.8454545 6.38181818,86.9454545 L26.4272727,71.4 L26.4272727,71.4 Z" />
      <path fill="#EA4335" d="M60,23.8636364 C68.8090909,23.8636364 76.7181818,26.8909091 82.9363636,32.8363636 L100.145455,15.6272727 C89.7545455,5.94545455 76.1727273,0 60,0 C36.5454545,0 16.2545455,13.4454545 6.38181818,33.0545455 L26.4272727,48.6 C31.1454545,34.4181818 44.3727273,23.8636364 60,23.8636364 L60,23.8636364 Z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <rect x="0" y="0" width="8.5" height="8.5" fill="#F25022" />
      <rect x="9.5" y="0" width="8.5" height="8.5" fill="#7FBA00" />
      <rect x="0" y="9.5" width="8.5" height="8.5" fill="#00A4EF" />
      <rect x="9.5" y="9.5" width="8.5" height="8.5" fill="#FFB900" />
    </svg>
  );
}
