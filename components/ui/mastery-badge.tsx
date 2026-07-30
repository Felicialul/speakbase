import { MASTERY_LABELS } from "@/lib/constants";
import type { MasteryStatus } from "@/lib/types";

export function MasteryBadge({ status }: { status: MasteryStatus }) {
  return <span className={`mastery-badge mastery-${status}`}>{MASTERY_LABELS[status]}</span>;
}
