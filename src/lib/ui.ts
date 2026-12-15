// Classes comuns do visual (o mesmo da tela de login). O Tailwind também lê as classes deste arquivo.

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900";

const btnBase = `inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium shadow-sm transition hover:-translate-y-px hover:shadow-md disabled:pointer-events-none disabled:opacity-50 ${focusRing}`;

export const btnPrimary = `${btnBase} bg-neutral-900 text-white hover:bg-neutral-800`;

export const btnSecondary = `${btnBase} border border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-50`;

export const card = "rounded-2xl border border-neutral-200 bg-white shadow-sm";

/** Campos de formulário (input, select, textarea). Sem margem: quem usa decide. */
export const field =
  "w-full rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 shadow-sm transition placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-4 focus:ring-neutral-900/10 disabled:bg-neutral-100 disabled:text-neutral-500";

export const fieldLabel = "block text-sm font-medium text-neutral-700";
