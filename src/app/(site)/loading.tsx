import { Container } from "@/components/ui/Container";

export default function PublicPageLoading() {
  return (
    <div className="py-12" role="status" aria-live="polite">
      <Container className="max-w-3xl">
        <span className="sr-only">Loading page...</span>
        <div aria-hidden="true" className="animate-pulse">
          <div className="h-9 w-3/4 rounded-md bg-subtle" />
          <div className="mt-4 h-4 w-full rounded bg-subtle" />
          <div className="mt-2 h-4 w-5/6 rounded bg-subtle" />
          <div className="mt-8 space-y-4">
            <div className="h-28 rounded-lg bg-subtle" />
            <div className="h-28 rounded-lg bg-subtle" />
            <div className="h-28 rounded-lg bg-subtle" />
          </div>
        </div>
      </Container>
    </div>
  );
}
