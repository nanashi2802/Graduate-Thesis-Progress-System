// The loading shape of A3 (R7b.7, UX-D-15, issue #85): the "consultations" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="consultations" label="Loading the consultations" />;
}
