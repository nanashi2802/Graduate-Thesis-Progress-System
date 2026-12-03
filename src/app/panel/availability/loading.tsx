// The loading shape of P3 (R7c.6, UX-D-15, issue #85): the "availability" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="availability" label="Loading the availability" />;
}
