// The loading shape of P1 (R7c.6, UX-D-15, issue #85): the "advisees" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="advisees" label="Loading the assignments" />;
}
