import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { GridBackdrop } from "@/components/GridBackdrop";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { QR_KINDS, summarizePayload, type QrKind } from "@/lib/qrContent";
import { btnPrimary, card } from "@/lib/ui";

function kindLabel(kind: QrKind): string {
  return QR_KINDS.find((k) => k.value === kind)?.label ?? kind;
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  // Confere aqui mesmo, sem contar com o redirect do layout: layout e página
  // renderizam em paralelo. E nunca `session?.user?.id` direto no where — com
  // undefined o Prisma ignora o filtro e devolveria QR codes de todo mundo.
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const qrCodes = await prisma.qrCode.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { scanEvents: true } } },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Seus QR codes</h1>
        <Link href="/dashboard/new" className={`${btnPrimary} shrink-0`}>
          + Novo QR code
        </Link>
      </div>

      {qrCodes.length === 0 ? (
        <div className={`${card} relative isolate mt-8 overflow-hidden px-6 py-16 text-center`}>
          <GridBackdrop />
          <p className="text-neutral-600">Você ainda não criou nenhum QR code.</p>
          <Link href="/dashboard/new" className={`${btnPrimary} mt-5`}>
            Criar o primeiro
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {qrCodes.map((qr) => (
            <li key={qr.id}>
              <Link
                href={`/dashboard/${qr.id}`}
                className={`${card} flex h-full items-center justify-between gap-4 p-5 transition hover:-translate-y-px hover:border-neutral-300 hover:shadow-md`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-neutral-900">{qr.name}</p>
                  <p className="mt-1 truncate text-sm text-neutral-500">
                    {qr.type === "DYNAMIC" ? "Dinâmico" : "Estático"} · {kindLabel(qr.kind)} ·{" "}
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {summarizePayload(qr.kind, qr.payload as any)}
                  </p>
                </div>
                {qr.type === "DYNAMIC" && (
                  <div className="shrink-0 text-right">
                    <p className="text-2xl font-semibold tabular-nums tracking-tight text-neutral-900">
                      {qr._count.scanEvents}
                    </p>
                    <p className="text-xs text-neutral-500">scan{qr._count.scanEvents === 1 ? "" : "s"}</p>
                  </div>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
