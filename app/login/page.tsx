export default async function Login({ searchParams }: { searchParams: Promise<{ wrong?: string }> }) {
  const { wrong } = await searchParams;
  const configured = Boolean(process.env.APP_PASSWORD);
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-accent text-white">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M5 12.5 10 17 19 7" /></svg>
      </span>
      <h1 className="display mt-5 text-4xl">Your job search</h1>
      <p className="mt-2 text-muted">Twenty minutes a day. Let's go.</p>
      {configured ? (
        <form action="/api/login" method="post" className="card mt-8 space-y-3 p-5">
          <label className="label" htmlFor="pw">Password</label>
          <input id="pw" name="password" type="password" autoFocus required className="field" />
          {wrong && <p className="text-sm text-warn">That password didn't match.</p>}
          <button className="btn-accent w-full">Sign in</button>
        </form>
      ) : (
        <p className="card mt-8 p-5 text-sm text-muted">
          This site has no password yet. In Vercel, open the project, go to Settings, Environment Variables, add
          APP_PASSWORD, then Redeploy.
        </p>
      )}
    </main>
  );
}
