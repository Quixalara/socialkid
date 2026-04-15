import { AuthForm } from "@/components/auth/auth-form";

export default function AuthPage() {
  return (
    <main className="relative flex min-h-[calc(100vh-88px)] items-center justify-center overflow-hidden px-4 py-12 sm:px-6">
      <div className="absolute left-[8%] top-[14%] h-52 w-52 animate-float rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="absolute bottom-[12%] right-[10%] h-64 w-64 animate-float rounded-full bg-violet-400/10 blur-3xl [animation-delay:800ms]" />

      <div className="grid w-full max-w-6xl gap-8 lg:grid-cols-[1.2fr_420px]">
        <div className="hidden rounded-[36px] border border-white/10 bg-white/5 p-10 backdrop-blur-xl lg:flex lg:flex-col lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.45em] text-cyan-100/70">Premium social network</p>
            <h1 className="mt-6 max-w-xl font-[family-name:var(--font-display)] text-6xl font-semibold leading-tight text-white">
              Des conversations immersives dans une interface verre liquide.
            </h1>
            <p className="mt-6 max-w-lg text-base leading-8 text-slate-300">
              Authentification, profil, feed de statuts, presence en ligne et messagerie temps reel dans une experience inspiree des dashboards les plus elegants.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              "Realtime messaging",
              "Glass bubbles",
              "Neon dark dashboard"
            ].map((label) => (
              <div
                key={label}
                className="rounded-[28px] border border-white/15 bg-white/8 p-4 text-sm text-slate-200 shadow-neon"
              >
                {label}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-center">
          <AuthForm />
        </div>
      </div>
    </main>
  );
}
