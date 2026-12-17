"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { QrEditor, type QrStyle } from "@/components/QrEditor";
import { showToast } from "@/components/Toaster";
import { QrPayloadFields, defaultPayloadFor } from "@/components/qr-forms/QrPayloadFields";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import {
  QR_KINDS,
  DYNAMIC_ONLY_KINDS,
  STATIC_ONLY_KINDS,
  getStaticContent,
  type QrKind,
} from "@/lib/qrContent";
import { normalizePixAmountInput, qrPayloadSchema } from "@/lib/qrPayloadSchema";
import { PREVIEW_SLUG } from "@/lib/site";
import { btnPrimary, card, field, fieldLabel } from "@/lib/ui";

function coerceForPreview(kind: QrKind, payload: Record<string, unknown>): Record<string, unknown> {
  if (kind === "LOCATION") {
    return {
      ...payload,
      lat: Number.parseFloat(String(payload.lat)) || 0,
      lng: Number.parseFloat(String(payload.lng)) || 0,
    };
  }
  if (kind === "PIX") {
    const amount = Number(normalizePixAmountInput(payload.amount));
    return { ...payload, amount: Number.isFinite(amount) && amount > 0 ? amount : undefined };
  }
  if (kind === "WIFI") {
    return { ...payload, hidden: Boolean(payload.hidden) };
  }
  return payload;
}

function previewContent(kind: QrKind, payload: Record<string, unknown>): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const content = getStaticContent(kind, coerceForPreview(kind, payload) as any);
    return content || "Preencha os campos para ver o QR";
  } catch {
    return "Preencha os campos para ver o QR";
  }
}

export default function NewQrCodePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<QrKind>("URL");
  const [type, setType] = useState<"STATIC" | "DYNAMIC">("DYNAMIC");
  const [payload, setPayload] = useState<Record<string, unknown>>(defaultPayloadFor("URL"));
  const [style, setStyle] = useState<QrStyle>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // 0 = sem desafio; cada número novo recria o widget, que assim gera outro token.
  const [challenge, setChallenge] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  const isDynamicOnly = DYNAMIC_ONLY_KINDS.includes(kind);
  const isStaticOnly = STATIC_ONLY_KINDS.includes(kind);
  const effectiveType = isDynamicOnly ? "DYNAMIC" : isStaticOnly ? "STATIC" : type;

  const previewData = useMemo(() => {
    // O dinâmico de verdade codifica /r/<slug>, que só existe depois de criar: a prévia usa
    // um link do mesmo tamanho (fica igual ao final) que só abre um aviso.
    if (effectiveType === "DYNAMIC") {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      return `${origin}/r/${PREVIEW_SLUG}`;
    }
    return previewContent(kind, payload);
  }, [effectiveType, kind, payload]);
  // Mesma validação que o servidor aplica ao criar.
  const payloadValid = useMemo(
    () => qrPayloadSchema.safeParse({ kind, payload }).success,
    [kind, payload]
  );

  let downloadBlockedReason: string | null = null;
  if (!name.trim()) {
    downloadBlockedReason = "Preencha o nome do QR code para liberar o download.";
  } else if (!payloadValid) {
    downloadBlockedReason = "Preencha o conteúdo do QR code corretamente para liberar o download.";
  } else if (effectiveType === "DYNAMIC") {
    downloadBlockedReason =
      "Esta é só uma prévia do visual e ainda não leva a lugar nenhum. Clique em “Criar QR code” para gerar o QR definitivo e liberar o download.";
  }

  function handleKindChange(next: QrKind) {
    setKind(next);
    setPayload(defaultPayloadFor(next));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/qrcodes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(turnstileToken ? { "X-Turnstile-Token": turnstileToken } : {}),
      },
      body: JSON.stringify({ name, type: effectiveType, kind, payload, style }),
    }).catch(() => null);

    setLoading(false);

    if (!res) {
      // O pedido pode ter chegado antes de a conexão cair: avisa para não criar em dobro.
      setError(
        "Sem resposta do servidor. Verifique sua internet e, antes de tentar de novo, veja em “Seus QR codes” se ele já foi criado."
      );
      return;
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      // O token vale uma vez só: se foi enviado, está gasto mesmo quando o erro é outro.
      if (turnstileToken || (res.status === 429 && body.requiresTurnstile)) {
        setChallenge((n) => n + 1);
        setTurnstileToken(null);
      }
      setError(body.error ?? "Não foi possível criar o QR code");
      return;
    }

    const { qrCode } = await res.json();
    showToast("QR code criado com sucesso!");
    router.push(`/dashboard/${qrCode.id}`);
  }

  return (
    <div>
      <Breadcrumbs items={[{ label: "Seus QR codes", href: "/dashboard" }, { label: "Novo QR code" }]} />
      <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Novo QR code</h1>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={fieldLabel}>Nome</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome do QR code"
              className={`mt-1 ${field}`}
            />
          </div>
          <div>
            <label className={fieldLabel}>Tipo de conteúdo</label>
            <select
              value={kind}
              onChange={(e) => handleKindChange(e.target.value as QrKind)}
              className={`mt-1 ${field}`}
            >
              {QR_KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={fieldLabel}>Estático ou dinâmico</label>
          <select
            value={effectiveType}
            disabled={isDynamicOnly || isStaticOnly}
            onChange={(e) => setType(e.target.value as "STATIC" | "DYNAMIC")}
            className={`mt-1 ${field}`}
          >
            <option value="DYNAMIC">Dinâmico (com estatísticas de scan, editável depois)</option>
            <option value="STATIC">Estático (sem rastreamento, conteúdo fixo)</option>
          </select>
          {isDynamicOnly && (
            <p className="mt-1 text-sm text-neutral-600">
              QR de aplicativo só funciona como dinâmico — é o nosso servidor que detecta Android
              ou iPhone na hora do scan e manda pra loja certa.
            </p>
          )}
          {isStaticOnly && (
            <p className="mt-1 text-sm text-neutral-600">
              {kind === "PIX"
                ? "QR de Pix só funciona como estático: o app do banco lê o código Pix gravado na imagem e não aceita um link."
                : "QR de Wifi só funciona como estático: a câmera só oferece \"conectar à rede\" quando os dados da rede estão gravados na imagem."}
            </p>
          )}
        </div>

        <div className={`${card} p-5`}>
          <QrPayloadFields kind={kind} payload={payload} onChange={setPayload} />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-neutral-900">Aparência</h2>
          <div className={`${card} mt-2 p-5`}>
            <QrEditor
              data={previewData}
              value={style}
              onChange={setStyle}
              fileName={name}
              downloadBlockedReason={downloadBlockedReason}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
            {error}
          </p>
        )}

        {challenge > 0 && <TurnstileWidget key={challenge} onToken={setTurnstileToken} />}

        <button
          type="submit"
          disabled={loading || (challenge > 0 && !turnstileToken)}
          className={btnPrimary}
        >
          {loading ? "Criando..." : "Criar QR code"}
        </button>
      </form>
    </div>
  );
}
