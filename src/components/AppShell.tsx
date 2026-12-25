import Link from "next/link";
import type { ReactNode } from "react";
import { getActiveGroup, listGroupsForUser } from "@/lib/groups";
import { getUser } from "@/lib/session";
import { AppMenu } from "./AppMenu";
import { Logo } from "./Logo";

/**
 * Rammen rundt appsidene. Innloggede får meny til venstre (fast fra xl, ellers skuff),
 * utloggede bare en linje med logoen.
 */
export async function AppShell({ children }: { children: ReactNode }) {
  const main = <main className="mx-auto max-w-5xl px-4 py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">{children}</main>;
  const user = await getUser();

  if (!user) {
    return (
      <>
        <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-14 max-w-5xl items-center px-4">
            <Link href="/" className="flex items-center gap-2 text-lg font-bold">
              <Logo />
              Dartkveld
            </Link>
          </div>
        </header>
        {main}
      </>
    );
  }

  const [groups, active] = await Promise.all([listGroupsForUser(user.id), getActiveGroup(user.id)]);
  return (
    <div className="xl:pl-64">
      <AppMenu userName={user.name} isAdmin={user.role === "admin"} groups={groups.map(({ id, name }) => ({ id, name }))} activeGroupId={active?.id ?? null} />
      {main}
    </div>
  );
}
