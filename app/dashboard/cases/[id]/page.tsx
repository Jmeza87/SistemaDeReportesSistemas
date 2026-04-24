import { createClient } from "@/lib/supabase/server";
import CaseDetailClient from "./CaseDetailClient";
import { redirect, notFound } from "next/navigation";

export const metadata = { title: "Detalle del Caso | Sistema IT MeruQ" };

export default async function CaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: caseData } = await supabase
    .from("cases")
    .select(`
      id, requester_name, description, status, created_at, updated_at,
      company_id, department_id, assigned_to, closure_observation,
      companies(name),
      departments(name),
      profiles(full_name),
      subtasks(id, description, completed)
    `)
    .eq("id", id)
    .single();

  if (!caseData) notFound();

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  return <CaseDetailClient caseData={caseData} userRole={profile?.role ?? "member"} currentUserId={user.id} />;
}
