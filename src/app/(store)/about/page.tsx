import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui/button";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "About Us",
  description: "Get to know " + site.name + " and discover the pieces that shape our collection.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  const { about } = site;
  return (
    <Container className="grid gap-9 py-10 sm:py-15 md:grid-cols-2 md:items-center lg:gap-18">
      <div className="max-w-xl">
        <p className="text-xs font-semibold tracking-[0.2em] text-terracotta-deep uppercase">About Us</p>
        <h1 className="mt-4 text-4xl text-forest sm:text-5xl lg:text-6xl">{about.title}</h1>
        <div className="mt-6 space-y-4 leading-relaxed text-muted">
          {about.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <ButtonLink href="/collections" className="mt-7">Explore collections <ArrowRight size={16} aria-hidden="true" /></ButtonLink>
      </div>
      <div className="relative aspect-[5/4] overflow-hidden bg-cream md:aspect-square">
        <Image src={about.image} alt={about.imageAlt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
      </div>
    </Container>
  );
}
