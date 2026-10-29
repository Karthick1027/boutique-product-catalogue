import { SearchX } from "lucide-react";
import { Container } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function StoreNotFound() {
  return (
    <Container className="py-16">
      <EmptyState
        icon={<SearchX className="size-6" aria-hidden="true" />}
        title="We couldn't find that page"
        action={
          <>
            <ButtonLink href="/menu">Browse the menu</ButtonLink>
            <ButtonLink href="/" variant="secondary">
              Go home
            </ButtonLink>
          </>
        }
      >
        The item may have been removed from the menu, or the link may be incorrect.
      </EmptyState>
    </Container>
  );
}
