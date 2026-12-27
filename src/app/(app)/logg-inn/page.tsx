import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { hasUsers } from "@/lib/auth";

export const metadata = { title: "Logg inn" };

export default async function LoginPage() {
  const open = !(await hasUsers());
  return (
    <Suspense>
      <AuthForm mode="login" openSignup={open} />
    </Suspense>
  );
}
