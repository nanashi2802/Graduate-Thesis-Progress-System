// The loading shape of S4 (R7a.10, UX-D-15, issue #85): the "schedule" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="schedule" label="Loading the schedule" />;
}
