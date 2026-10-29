import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { InquiryStatus } from "@/types";

export const inquiryStatusLabels: Record<InquiryStatus, string> = {
  pending: "Pending confirmation",
  confirmed: "Confirmed by you",
  declined: "Declined",
  completed: "Completed",
  cancelled: "Cancelled",
};

const tones: Record<InquiryStatus, BadgeTone> = {
  pending: "warning",
  confirmed: "success",
  declined: "danger",
  completed: "sage",
  cancelled: "neutral",
};

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  return <Badge tone={tones[status]}>{inquiryStatusLabels[status]}</Badge>;
}
