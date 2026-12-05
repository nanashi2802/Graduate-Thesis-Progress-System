// The loading shape of A1 (R7b.7, UX-D-15, issue #85): the "advisees" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="advisees" label="Loading the advisees" />;
}
