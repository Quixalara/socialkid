import { AuthForm } from "@/components/auth/auth-form";

export default function AuthPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="mobile-shell relative overflow-hidden rounded-[38px] px-5 py-8 sm:px-8">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#2f6bff]/18 to-transparent" />
        <div className="pointer-events-none absolute left-10 top-28 h-2 w-2 rounded-full bg-[#77a1ff]" />
        <div className="pointer-events-none absolute right-12 top-40 h-3 w-3 rounded-full bg-[#77a1ff]" />
        <div className="pointer-events-none absolute bottom-28 left-12 h-2 w-2 rounded-full bg-[#5a8bff]" />
        <div className="relative flex min-h-[calc(100dvh-4rem)] items-center justify-center">
          <AuthForm />
        </div>
      </div>
    </main>
  );
}
