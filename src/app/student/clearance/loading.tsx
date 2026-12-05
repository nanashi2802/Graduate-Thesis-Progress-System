// The loading shape of S6 (R7a.10, UX-D-15, issue #85): the "clearance" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="clearance" label="Loading the clearance items" />;
}
