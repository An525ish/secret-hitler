import Link from 'next/link';

export default function Home() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <h1 className="font-display text-6xl leading-none font-black tracking-tight uppercase">
        Secret
        <br />
        <span className="text-fascist">Hitler</span>
      </h1>
      <p className="text-paper-muted">The lobby and game screens land in the next milestone.</p>
      {process.env.NODE_ENV !== 'production' && (
        <Link href="/dev/ui" className="text-brass underline underline-offset-4">
          Open the component gallery
        </Link>
      )}
    </main>
  );
}
