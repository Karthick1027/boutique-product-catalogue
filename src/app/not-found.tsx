import { Container, SectionHeading } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex-1">
      <Container className="py-20">
        <SectionHeading as="h1" title="Page not found" description="The page you’re looking for may have moved." />
        <ButtonLink href="/collections" className="mt-7">Browse collections</ButtonLink>
      </Container>
    </main>
  );
}
