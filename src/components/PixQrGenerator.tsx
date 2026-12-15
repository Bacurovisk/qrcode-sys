"use client";

import { useMemo, useState } from "react";
import { QrEditor, type QrStyle } from "@/components/QrEditor";
import { QrPayloadFields, defaultPayloadFor } from "@/components/qr-forms/QrPayloadFields";
import { buildPix } from "@/lib/qrContent";
import { pixPayloadSchema } from "@/lib/qrPayloadSchema";
import { btnPrimary, card } from "@/lib/ui";

const PLACEHOLDER = "Preencha os campos para ver o QR";

/**
 * Gerador de QR code Pix sem login: tudo roda no navegador (buildPix + preview),
 * o servidor não recebe nem grava nada — por isso não precisa de rate limit.
 */
export function PixQrGenerator() {
  const [payload, setPayload] = useState<Record<string, unknown>>(defaultPayloadFor("PIX"));
  const [style, setStyle] = useState<QrStyle>({});
  const [copied, setCopied] = useState(false);

  // Mesma validação do servidor ao criar um QR Pix; também converte o valor em número.
  const brCode = useMemo(() => {
    const parsed = pixPayloadSchema.safeParse({ kind: "PIX", payload });
    return parsed.success ? buildPix(parsed.data.payload) : null;
  }, [payload]);

  async function handleCopy() {
    if (!brCode) return;
    try {
      await navigator.clipboard.writeText(brCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Sem permissão de área de transferência: o código continua visível pra copiar à mão.
    }
  }

  return (
    <div className="space-y-6">
      <div className={`${card} p-5`}>
        <QrPayloadFields
          kind="PIX"
          payload={payload}
          onChange={(next) => {
            setPayload(next);
            setCopied(false);
          }}
        />
      </div>

      <div className={`${card} p-5`}>
        <h2 className="text-sm font-semibold text-neutral-900">Pix copia e cola</h2>
        {brCode ? (
          <>
            <textarea
              readOnly
              value={brCode}
              rows={3}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Código Pix copia e cola"
              className="mt-2 w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50 p-3 font-mono text-xs text-neutral-700"
            />
            <button
              type="button"
              onClick={handleCopy}
              className={`${btnPrimary} mt-3`}
            >
              {copied ? "Copiado!" : "Copiar código"}
            </button>
          </>
        ) : (
          <p className="mt-2 text-sm text-neutral-600">
            Preencha chave, nome e cidade para gerar o código.
          </p>
        )}
      </div>

      <div>
        <h2 className="text-sm font-semibold text-neutral-900">Aparência e download</h2>
        <div className={`${card} mt-2 p-5`}>
          <QrEditor
            data={brCode ?? PLACEHOLDER}
            value={style}
            onChange={setStyle}
            fileName="qrcode-pix"
            downloadBlockedReason={
              brCode ? null : "Preencha chave, nome e cidade para liberar o download."
            }
          />
        </div>
      </div>
    </div>
  );
}
