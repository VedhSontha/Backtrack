import Link from "next/link";
import { Wordmark } from "@/components/brand/Logo";

export default function Home() {
  return (
    <main id="main" className="min-h-dvh grid place-items-center bg-forest text-paper p-6">
      <div className="grid gap-6 justify-items-center text-center">
        <Wordmark />
        <h1 className="text-5xl font-extrabold">Find the gap behind the gap.</h1>
        <Link href="/app" className="btn btn-primary">Open the app</Link>
      </div>
    </main>
  );
}
