"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { Container } from "@/components/layout/section";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function StoreError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Container className="py-16">
      <EmptyState
        icon={<TriangleAlert className="size-6" aria-hidden="true" />}
        title="Something went wrong"
        action={
          <>
            <Button onClick={reset} icon={<RotateCcw className="size-4" aria-hidden="true" />}>
              Try again
            </Button>
            <ButtonLink href="/" variant="secondary">
              Go home
            </ButtonLink>
          </>
        }
      >
        We couldn&apos;t load this page just now. Your basket is saved on this device.
      </EmptyState>
    </Container>
  );
}
