// The loading shape of S1 (R7a.10, UX-D-15, issue #85): the "student-dashboard" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="student-dashboard" label="Loading the dashboard" />;
}
