"use client";

import { useEffect, useState } from "react";

const EVENT = "qrcode-sys:toast";

/** Mostra um aviso rápido de sucesso. Precisa do <Toaster /> no layout da página. */
export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

/** Fica no layout, que não desmonta na navegação: o aviso sobrevive à troca de página. */
export function Toaster() {
  const [toast, setToast] = useState<{ message: string } | null>(null);

  useEffect(() => {
    const onToast = (e: Event) => setToast({ message: (e as CustomEvent<string>).detail });
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
      {toast && (
        <p className="flex items-center gap-2.5 rounded-xl bg-neutral-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
          <span
            aria-hidden="true"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-600 text-xs"
          >
            ✓
          </span>
          {toast.message}
        </p>
      )}
    </div>
  );
}
