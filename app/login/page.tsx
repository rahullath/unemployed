export default async function Login({ searchParams }: { searchParams: Promise<{ wrong?: string }> }) {
  const { wrong } = await searchParams;
  const configured = Boolean(process.env.APP_PASSWORD);
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Your job search</h1>
      {configured ? (
        <form action="/api/login" method="post" className="mt-6 space-y-3">
          <label className="label" htmlFor="pw">Password</label>
          <input id="pw" name="password" type="password" autoFocus required className="field" />
          {wrong && <p className="text-sm text-warn">That password didn't match.</p>}
          <button className="btn-primary w-full">Sign in</button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-muted">
          This site has no password yet. In Vercel, open the project, go to Settings → Environment Variables, add
          APP_PASSWORD, then redeploy.
        </p>
      )}
    </main>
  );
}
