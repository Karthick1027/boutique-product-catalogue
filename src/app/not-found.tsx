import { ArrowRight } from "lucide-react";
import { Container, SectionHeading } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";

export default function NotFound() {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <Container className="flex min-h-[4.5rem] items-center"><Logo /></Container>
      </header>
      <main className="flex-1">
        <Container className="py-12 sm:py-17">
          <div className="rounded-xs border border-line bg-surface px-6 py-12 text-center sm:px-10 sm:py-17">
            <SectionHeading as="h1" title="Page not found" description="The page you’re looking for may have moved." className="justify-center" />
            <ButtonLink href="/collections" className="mt-7">Browse collections <ArrowRight size={16} aria-hidden="true" /></ButtonLink>
          </div>
        </Container>
      </main>
    </>
  );
}
