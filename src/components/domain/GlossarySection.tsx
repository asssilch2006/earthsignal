import { GLOSSARY_ITEMS } from "@/lib/constants";
import { Expander } from "./Expander";

export function GlossarySection({ onCream = false }: { onCream?: boolean }) {
  return (
    <Expander title="Plain-language statistical & Earth-observation glossary" onCream={onCream}>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {GLOSSARY_ITEMS.map((item) => (
          <div
            key={item.term}
            className="rounded-[12px] border border-[#3E6B75] bg-[#04161A] p-3"
          >
            <dt className="font-display text-sm font-bold text-[#F2F5F7]">
              {item.term}
            </dt>
            <dd className="mt-1 text-xs leading-relaxed text-[#B5C8CE]">
              {item.plainExplanation}
            </dd>
          </div>
        ))}
      </dl>
    </Expander>
  );
}
