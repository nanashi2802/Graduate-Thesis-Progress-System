// The loading shape of A4 (R7b.7, UX-D-15, issue #85): the "availability" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="availability" label="Loading the availability" />;
}
