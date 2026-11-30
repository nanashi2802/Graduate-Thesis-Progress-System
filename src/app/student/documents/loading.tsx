// The loading shape of S3 (R7a.10, UX-D-15, issue #85): the "documents" preset of the loading pattern.
import { PageLoadingBlocks } from "@/components/patterns/loading";

export default function Loading() {
  return <PageLoadingBlocks kind="documents" label="Loading the documents" />;
}
