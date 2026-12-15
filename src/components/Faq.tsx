import { card } from "@/lib/ui";

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className={`${card} divide-y divide-neutral-200`}>
      {items.map((item) => (
        <details key={item.q} className="group px-5 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-neutral-900 [&::-webkit-details-marker]:hidden">
            {item.q}
            <span
              aria-hidden="true"
              className="text-xl leading-none text-neutral-400 transition-transform group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="mt-2 leading-relaxed text-neutral-600">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
