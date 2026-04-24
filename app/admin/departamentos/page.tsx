import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import DepartamentosClient from "./DepartamentosClient";

export const metadata = { title: "Departamentos | Admin IT MeruQ" };

export default async function DepartamentosPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") redirect("/dashboard");

  const { data: departments } = await supabase
    .from("departments")
    .select("*, companies(name)")
    .order("name", { ascending: true });

  const { data: companies } = await supabase
    .from("companies")
    .select("id, name")
    .order("name", { ascending: true });

  return <DepartamentosClient initialDepartments={departments || []} companies={companies || []} />;
}
