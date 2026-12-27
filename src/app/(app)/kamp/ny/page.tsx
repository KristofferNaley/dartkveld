import { PageTitle } from "@/components/ui";
import { listGroupMembers, requireGroup } from "@/lib/groups";
import { lastTeams } from "@/lib/matches";
import { requireUser } from "@/lib/session";
import { NewMatchForm } from "./NewMatchForm";

export const metadata = { title: "Ny kamp" };

export default async function NewMatchPage() {
  const user = await requireUser("/kamp/ny");
  const group = await requireGroup(user.id);
  const [users, last] = await Promise.all([listGroupMembers(group.id), lastTeams(group.id, user.id)]);
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub={`Velg spill, lag og spillere i ${group.name}`}>Ny kamp</PageTitle>
      <NewMatchForm key={group.id} last={last} users={users} me={{ id: user.id, name: user.name }} />
    </div>
  );
}
