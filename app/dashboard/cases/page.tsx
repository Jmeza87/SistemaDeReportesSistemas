import { createClient } from "@/lib/supabase/server";
import CasesClientPage from "./CasesClient";
import { redirect } from "next/navigation";

export const metadata = { title: "Casos | Sistema IT MeruQ" };

export default async function CasesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page } = await searchParams;
  const currentPage = parseInt(page || "1", 10);
  const pageSize = 20;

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
      `, { count: 'exact' })
      .neq("status", "Culminada");

  if (profile?.role !== "admin") {
    casesQuery = casesQuery.eq("assigned_to", user.id);
  }

  const from = (currentPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const [{ data: cases, count }, { data: profiles }] = await Promise.all([
    casesQuery.order("created_at", { ascending: false }).range(from, to),
    supabase.from("profiles").select("id, full_name, role").order("full_name"),
  ]);

  const totalPages = Math.ceil((count || 0) / pageSize);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <CasesClientPage initialCases={(cases ?? []) as any[]} profiles={(profiles ?? []) as any[]} currentUserId={user.id} currentPage={currentPage} totalPages={totalPages} totalCount={count || 0} />;
}
