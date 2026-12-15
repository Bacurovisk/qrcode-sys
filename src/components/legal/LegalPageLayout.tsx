import type { ReactNode } from "react";
import { GridBackdrop } from "@/components/GridBackdrop";
import { PublicFooter, PublicHeader } from "@/components/PublicLayout";
import { card } from "@/lib/ui";

export function LegalPageLayout({
  title,
  lastUpdated,
  children,
}: {
  title: string;
  lastUpdated: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <PublicHeader />
      <main className="flex-1">
        <div className="relative isolate overflow-hidden">
          <GridBackdrop />
          <div className="mx-auto max-w-3xl px-4 pt-14 pb-10">
            <h1 className="text-3xl font-bold tracking-tight text-neutral-900">{title}</h1>
            <p className="mt-2 text-sm text-neutral-500">Última atualização: {lastUpdated}</p>
          </div>
        </div>
        <div className="mx-auto max-w-3xl px-4 pb-16">
          <article className={`${card} p-6 sm:p-10 [&>*:last-child]:mb-0`}>{children}</article>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function LegalH2({ children }: { children: ReactNode }) {
  return <h2 className="mt-8 mb-3 text-lg font-semibold tracking-tight text-neutral-900">{children}</h2>;
}

export function LegalP({ children }: { children: ReactNode }) {
  return <p className="mb-4 leading-relaxed text-neutral-700">{children}</p>;
}

export function LegalUl({ children }: { children: ReactNode }) {
  return <ul className="mb-4 list-disc space-y-1 pl-6 text-neutral-700">{children}</ul>;
}
