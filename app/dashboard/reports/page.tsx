import { createClient } from "@/lib/supabase/server";
import ReportsClient from "./ReportsClient";
import { redirect } from "next/navigation";

export const metadata = { title: "Reportes | Sistema IT MeruQ" };

export default async function ReportsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();

  let casesQuery = supabase
      .from("cases")
      .select(`
        id, requester_name, description, status, created_at, assigned_to,
        companies(name),
        departments(name),
        profiles(full_name),
        subtasks(id, completed)
      `);

  if (profile?.role !== "admin") {
    casesQuery = casesQuery.eq("assigned_to", user.id);
  }

  const [{ data: cases }, { data: profiles }] = await Promise.all([
    casesQuery.order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name").order("full_name"),
  ]);

  return <ReportsClient cases={cases ?? []} profiles={profiles ?? []} />;
}
