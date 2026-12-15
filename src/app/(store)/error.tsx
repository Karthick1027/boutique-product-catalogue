"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { Container } from "@/components/layout/section";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function StoreError({ reset }: { reset: () => void }) {
  return (
    <Container className="py-16">
      <EmptyState
        icon={<TriangleAlert className="size-6" aria-hidden="true" />}
        title="Something went wrong"
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={reset}><RotateCcw className="size-4" aria-hidden="true" />Try again</Button>
            <ButtonLink href="/" variant="secondary">Go home</ButtonLink>
          </div>
        }
      >
        We couldn&apos;t load this page just now.
      </EmptyState>
    </Container>
  );
}
