"use client";

import { useState, useTransition } from "react";
import { removeDemoContent } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "./confirm-dialog";
import { useToast } from "./toast";

export function DemoContentPanel({ count }: { count: number }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const { notify } = useToast();
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-[#ecd6a8] bg-warning-50 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-semibold text-warning">Sample content is live on your storefront</p>
        <p className="mt-1 text-sm text-espresso/80">
          {count} sample {count === 1 ? "record is" : "records are"} marked “Sample”. Remove them once your real products are added.
        </p>
      </div>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Remove sample content
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Remove all sample content?"
        confirmLabel="Remove samples"
        pending={pending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await removeDemoContent();
            notify(result.ok ? "success" : "error", result.ok ? `Removed ${result.data.removed} sample records.` : result.error);
            if (result.ok) setOpen(false);
          })
        }
      >
        This deletes every sample product, and every sample category that has no real products. Your own products are not affected.
      </ConfirmDialog>
    </div>
  );
}
