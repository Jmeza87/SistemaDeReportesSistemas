import { createClient } from "@/lib/supabase/server";
import CasesClientPage from "./CasesClient";
import { redirect } from "next/navigation";

export const metadata = { title: "Casos | Sistema IT MeruQ" };

export default async function CasesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();

  let casesQuery = supabase
      .from("cases")
      .select(`
        id, requester_name, description, status, created_at, updated_at, assigned_to,
        company_id, department_id,
        companies(name),
        departments(name),
        profiles(full_name),
        subtasks(id, description, completed)
      `);

  if (profile?.role !== "admin") {
    casesQuery = casesQuery.eq("assigned_to", user.id);
  }

  const [{ data: cases }, { data: profiles }] = await Promise.all([
    casesQuery.order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name, role").order("full_name"),
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <CasesClientPage initialCases={(cases ?? []) as any[]} profiles={(profiles ?? []) as any[]} currentUserId={user.id} />;
}

