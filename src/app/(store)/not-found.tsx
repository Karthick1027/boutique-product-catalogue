import { ArrowRight } from "lucide-react";
import { Container, SectionHeading } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui/button";

export default function StoreNotFound() {
  return (
    <Container className="py-12 sm:py-17">
      <div className="rounded-xs border border-line bg-surface px-6 py-12 text-center sm:px-10 sm:py-17">
        <SectionHeading as="h1" title="Page not found" description="Explore the collection to find an available piece." className="justify-center" />
        <ButtonLink href="/collections" className="mt-7">Browse collections <ArrowRight size={16} aria-hidden="true" /></ButtonLink>
      </div>
    </Container>
  );
}
