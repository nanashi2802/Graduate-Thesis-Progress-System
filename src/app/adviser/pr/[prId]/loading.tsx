// The loading shape of A2 (R7b.7, UX-D-15, issue #85): the "workspace" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="workspace" label="Loading the manuscript" />;
}
