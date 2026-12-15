"use client";

import { useEffect, useRef } from "react";
import QRCodeStyling from "qr-code-styling";
import { buildQrOptions, frameExtension, type QrStyle } from "@/lib/qrStyle";
import { PREVIEW_SLUG } from "@/lib/site";

// Escanear uma miniatura sem querer abre o aviso de prévia, não um texto solto.
// Só roda nos efeitos (navegador), então window existe.
const sampleData = () => `${window.location.origin}/r/${PREVIEW_SLUG}`;

/** Miniatura não-interativa de um estilo — usada nos cards de modelo/padrão/moldura. */
export function QrThumb({ style, size = 64 }: { style: QrStyle; size?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<QRCodeStyling | null>(null);
  const styleRef = useRef(style);
  const styleKey = JSON.stringify(style);

  useEffect(() => {
    const qr = new QRCodeStyling(buildQrOptions(sampleData(), styleRef.current, size));
    qr.applyExtension(frameExtension(() => styleRef.current));
    qrRef.current = qr;
    const container = containerRef.current;
    if (container) qr.append(container);
    // Limpa no unmount (e no double-mount do StrictMode, que senão duplicaria o canvas).
    return () => container?.replaceChildren();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    styleRef.current = style;
    qrRef.current?.update(buildQrOptions(sampleData(), style, size));
    // styleKey cobre mudanças de conteúdo sem re-render a cada novo objeto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleKey, size]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none [&>canvas]:h-auto [&>canvas]:max-w-full"
    />
  );
}
