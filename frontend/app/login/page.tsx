import { AuthScreen } from "@/lib/auth-screen";
export default async function Login({ searchParams }: {
  searchParams: Promise<{ registered?: string; verified?: string }>;
}) {
  const { registered, verified } = await searchParams;
  const note = verified === "1"
    ? "Email verified. Sign in to continue."
    : registered === "1" ? "Account created. Sign in to continue." : "";
  return <AuthScreen initial="login" initialNote={note} />;
}
