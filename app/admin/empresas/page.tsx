import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import EmpresasClient from "./EmpresasClient";

export const metadata = { title: "Empresas | Admin IT MeruQ" };

export default async function EmpresasPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/dashboard");

  const { data: companies } = await supabase
    .from("companies")
    .select("*")
    .order("name", { ascending: true });

  return <EmpresasClient initialCompanies={companies || []} />;
}
