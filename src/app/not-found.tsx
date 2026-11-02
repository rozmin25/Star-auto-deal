import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-bold">Page not found</h1>
        <Link href="/" className="mt-6 inline-flex min-h-11 items-center text-accent-text underline">Back to home</Link>
      </div>
    </main>
  );
}
