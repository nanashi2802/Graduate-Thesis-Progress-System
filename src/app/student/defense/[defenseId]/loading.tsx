// The loading shape of S5 (R7a.10, UX-D-15, issue #85): the "results" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="results" label="Loading the defense results" />;
}
