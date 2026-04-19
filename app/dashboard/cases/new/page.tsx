import { createClient } from "@/lib/supabase/server";
import NewCaseClient from "./NewCaseClient";
import { redirect } from "next/navigation";

export const metadata = { title: "Nuevo Caso | Sistema IT MeruQ" };

export default async function NewCasePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: companies }, { data: profiles }] = await Promise.all([
    supabase.from("companies").select("id, name").order("name"),
    supabase.from("profiles").select("id, full_name, role").order("full_name"),
  ]);

  const { data: departments } = await supabase
    .from("departments")
    .select("id, name, company_id")
    .order("name");

  return (
    <NewCaseClient
      companies={companies ?? []}
      departments={departments ?? []}
      profiles={profiles ?? []}
      currentUserId={user.id}
    />
  );
}
