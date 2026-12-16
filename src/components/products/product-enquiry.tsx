"use client";

import { MessageCircle } from "lucide-react";
import { useId, useState } from "react";
import { buttonClasses, ButtonLink } from "@/components/ui/button";
import { buildProductQuestionMessage, buildWhatsAppUrl } from "@/lib/whatsapp/message";

export function ProductEnquiry({ boutique, number, name, id, url, sizes, colours }: {
  boutique: string;
  number: string;
  name: string;
  id: string;
  url: string;
  sizes: string[];
  colours: string[];
}) {
  const [size, setSize] = useState(sizes.length === 1 ? sizes[0] : "");
  const [colour, setColour] = useState(colours.length === 1 ? colours[0] : "");
  const enquiry = buildWhatsAppUrl(number, buildProductQuestionMessage(boutique, name, url, { id, size, colour }));

  return (
    <div className="mt-6 space-y-4">
      <VariantOptions label="Available sizes" options={sizes} value={size} onChange={setSize} />
      <VariantOptions label="Available colours" options={colours} value={colour} onChange={setColour} />
      {enquiry ? (
        <a href={enquiry} target="_blank" rel="noopener noreferrer" className={buttonClasses("whatsapp", "lg", "mt-2 w-full sm:w-auto")}>
          <MessageCircle size={19} aria-hidden="true" /> Enquire on WhatsApp
        </a>
      ) : (
        <ButtonLink href="/contact" size="lg" className="mt-2 w-full sm:w-auto">Contact the boutique</ButtonLink>
      )}
    </div>
  );
}

function VariantOptions({ label, options, value, onChange }: {
  label: string;
  options: string[];
  value: string;
  onChange: (option: string) => void;
}) {
  const name = useId();
  if (!options.length) return null;

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} className="peer sr-only" />
            <span className="inline-flex min-h-11 items-center border border-line-strong px-3 text-sm peer-checked:border-forest peer-checked:bg-forest peer-checked:text-on-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
