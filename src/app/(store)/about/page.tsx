import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Container, SectionHeading } from "@/components/layout/section";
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
    <Container className="grid gap-8 py-9 sm:py-14 md:grid-cols-[1.05fr_0.95fr] md:items-center lg:gap-16">
      <div className="min-w-0 py-2 md:py-6">
        <SectionHeading as="h1" eyebrow="About Us" title={about.title} />
        <div className="mt-6 space-y-4 leading-relaxed text-muted">
          {about.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
        <ButtonLink href="/collections" size="lg" className="mt-7">Explore collections <ArrowRight size={16} aria-hidden="true" /></ButtonLink>
      </div>
      <div className="relative aspect-[5/4] overflow-hidden bg-cream md:aspect-[4/5]">
        <Image src={about.image} alt={about.imageAlt} fill sizes="(min-width: 768px) 48vw, 100vw" className="object-cover object-[50%_60%]" />
        <span className="pointer-events-none absolute inset-3 border border-white/45 sm:inset-5" aria-hidden="true" />
      </div>
    </Container>
  );
}
