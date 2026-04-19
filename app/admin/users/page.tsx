import { createClient } from "@/lib/supabase/server";
import UsersClient from "./UsersClient";

export const metadata = { title: "Gestión de Usuarios | Sistema IT MeruQ" };

export default async function AdminUsersPage() {
  const supabase = await createClient();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, role, created_at")
    .order("created_at", { ascending: true });

  return <UsersClient profiles={profiles ?? []} />;
}
