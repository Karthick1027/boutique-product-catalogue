import { Container, SectionHeading } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui/button";

export default function StoreNotFound() {
  return (
    <Container className="py-20">
      <SectionHeading as="h1" title="Page not found" description="Explore the collection to find an available piece." />
      <ButtonLink href="/collections" className="mt-7">Browse collections</ButtonLink>
    </Container>
  );
}
