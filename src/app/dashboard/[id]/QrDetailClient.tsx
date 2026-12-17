"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QrEditor, type QrStyle } from "@/components/QrEditor";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { LocalDateTime } from "@/components/LocalDateTime";
import { QrPayloadFields } from "@/components/qr-forms/QrPayloadFields";
import { getStaticContent, QR_KINDS, STATIC_ONLY_KINDS, type QrKind } from "@/lib/qrContent";
import { qrPayloadSchema } from "@/lib/qrPayloadSchema";
import { btnPrimary, card, field, fieldLabel } from "@/lib/ui";

type ScanEvent = {
  id: string;
  scannedAt: string;
  userAgent: string | null;
  referrer: string | null;
};

type QrCodeDetail = {
  id: string;
  name: string;
  type: "STATIC" | "DYNAMIC";
  kind: QrKind;
  slug: string | null;
  payload: Record<string, unknown>;
  style: Record<string, unknown>;
  totalScans: number;
  recentScans: ScanEvent[];
};

function kindLabel(kind: QrKind): string {
  return QR_KINDS.find((k) => k.value === kind)?.label ?? kind;
}

const NO_RESPONSE = "Sem resposta do servidor. Verifique sua internet e tente de novo.";

export function QrDetailClient({ qrCode }: { qrCode: QrCodeDetail }) {
  const router = useRouter();
  const [name, setName] = useState(qrCode.name);
  const [payload, setPayload] = useState<Record<string, unknown>>(qrCode.payload);
  const [style, setStyle] = useState<QrStyle>(qrCode.style as QrStyle);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const encodedData = useMemo(() => {
    if (qrCode.type === "DYNAMIC" && qrCode.slug) {
      if (typeof window !== "undefined") {
        return `${window.location.origin}/r/${qrCode.slug}`;
      }
      return `/r/${qrCode.slug}`;
    }
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return getStaticContent(qrCode.kind, payload as any) || "";
    } catch {
      return "";
    }
  }, [qrCode.type, qrCode.slug, qrCode.kind, payload]);

  const payloadValid = useMemo(
    () => qrPayloadSchema.safeParse({ kind: qrCode.kind, payload }).success,
    [qrCode.kind, payload]
  );

  let downloadBlockedReason: string | null = null;
  if (!name.trim()) {
    downloadBlockedReason = "Preencha o nome do QR code para liberar o download.";
  } else if (qrCode.type === "DYNAMIC" ? !payloadValid : !encodedData) {
    downloadBlockedReason = "Preencha o conteúdo do QR code corretamente para liberar o download.";
  }

  async function handleSave() {
    setError(null);
    setSaved(false);
    setSaving(true);

    const body: Record<string, unknown> = { name, style };
    if (qrCode.type === "DYNAMIC") {
      body.payload = payload;
    }

    const res = await fetch(`/api/qrcodes/${qrCode.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);

    setSaving(false);

    if (!res) {
      setError(NO_RESPONSE);
      return;
    }

    if (!res.ok) {
      const resBody = await res.json().catch(() => ({}));
      setError(resBody.error ?? "Não foi possível salvar");
      return;
    }

    setSaved(true);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm("Excluir este QR code? Essa ação não pode ser desfeita.")) return;
    setError(null);
    setDeleting(true);
    const res = await fetch(`/api/qrcodes/${qrCode.id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      setDeleting(false);
      setError(res ? "Não foi possível excluir" : NO_RESPONSE);
    }
  }

  return (
    // No mobile: dados → aparência (download por último) → salvar.
    // No desktop a aparência continua no topo, como antes.
    <div className="flex flex-col gap-8">
      <div>
        <Breadcrumbs items={[{ label: "Seus QR codes", href: "/dashboard" }, { label: qrCode.name }]} />
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-3xl font-bold tracking-tight text-neutral-900">{qrCode.name}</h1>
            <p className="text-sm text-neutral-600">{kindLabel(qrCode.kind)}</p>
          </div>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="shrink-0 rounded-xl border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-600 shadow-sm transition hover:bg-red-50 disabled:opacity-50"
          >
            {deleting ? "Excluindo..." : "Excluir"}
          </button>
        </div>
      </div>

      {/* QRs criados antes de Pix/Wifi virarem só-estáticos: o link /r/ continua
          funcionando (podem estar impressos), mas o uso principal não. */}
      {qrCode.type === "DYNAMIC" && STATIC_ONLY_KINDS.includes(qrCode.kind) && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="font-medium">
            Este QR {qrCode.kind === "PIX" ? "Pix" : "de Wifi"} é dinâmico e não funciona como deveria.
          </p>
          <p className="mt-1">
            {qrCode.kind === "PIX"
              ? "O app do banco não aceita o link que está na imagem, então quem escanear pelo banco vê \"QR inválido\". Pela câmera do celular ainda abre uma página com o Pix copia e cola."
              : "A câmera do celular não oferece \"conectar à rede\" pelo link que está na imagem: abre uma página com a senha para copiar."}{" "}
            Crie um QR novo, que agora sai estático, e troque o impresso quando puder.
          </p>
          <Link href="/dashboard/new" className="mt-2 inline-block font-medium underline">
            Criar QR estático
          </Link>
        </div>
      )}

      <div className={`${card} order-2 p-5 md:order-1`}>
        <QrEditor
          data={encodedData}
          value={style}
          onChange={setStyle}
          fileName={name}
          downloadBlockedReason={downloadBlockedReason}
        />
      </div>

      <div className={`${card} order-1 space-y-4 p-5 md:order-2`}>
        <h2 className="font-semibold tracking-tight text-neutral-900">Editar</h2>
        <div>
          <label className={fieldLabel}>Nome</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`mt-1 ${field}`}
          />
        </div>
        {qrCode.type === "DYNAMIC" ? (
          <QrPayloadFields kind={qrCode.kind} payload={payload} onChange={setPayload} />
        ) : (
          <p className="text-sm text-neutral-600">
            QR estático: o conteúdo já está impresso no desenho e não pode ser alterado. Crie um
            novo QR code se precisar de outro conteúdo.
          </p>
        )}
      </div>

      {/* Fora do card de dados pra, no mobile, ficar depois da aparência (salva as duas coisas). */}
      <div className="order-3 space-y-2">
        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
            {error}
          </p>
        )}
        {saved && <p className="text-sm font-medium text-green-700">Salvo.</p>}
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className={btnPrimary}
        >
          {saving ? "Salvando..." : "Salvar alterações"}
        </button>
      </div>

      {qrCode.type === "DYNAMIC" && (
        <div className={`${card} order-4 p-5`}>
          <h2 className="font-semibold tracking-tight text-neutral-900">Estatísticas</h2>
          <p className="mt-2 text-4xl font-bold tabular-nums tracking-tight text-neutral-900">{qrCode.totalScans}</p>
          <p className="text-sm text-neutral-600">scans no total</p>

          {qrCode.recentScans.length > 0 && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-neutral-600">
                    <th className="pb-2 pr-4 font-medium">Data</th>
                    <th className="pb-2 font-medium">Origem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {qrCode.recentScans.map((scan) => (
                    <tr key={scan.id}>
                      <td className="whitespace-nowrap py-2 pr-4 text-neutral-900">
                        <LocalDateTime value={scan.scannedAt} />
                      </td>
                      <td className="max-w-[200px] truncate py-2 text-neutral-600">
                        {scan.referrer ?? "Direto"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
