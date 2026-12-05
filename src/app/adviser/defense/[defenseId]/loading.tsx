// The loading shape of A5 (R7b.7, UX-D-15, issue #85): the "defense-day" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="defense-day" label="Loading Defense Day" />;
}
