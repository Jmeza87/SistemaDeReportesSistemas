import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export const metadata = { title: "Panel Principal | Sistema IT MeruQ" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user!.id)
    .single();

  let casesQuery = supabase.from("cases").select("id, status, created_at, assigned_to");
  if (profile?.role !== "admin") {
    casesQuery = casesQuery.eq("assigned_to", user!.id);
  }
  const { data: cases } = await casesQuery;

  const total = cases?.length ?? 0;
  const solicitudes = cases?.filter((c) => c.status === "Solicitud").length ?? 0;
  const ejecucion = cases?.filter((c) => c.status === "En Ejecución").length ?? 0;
  const culminadas = cases?.filter((c) => c.status === "Culminada").length ?? 0;

  // Casos del mes actual
  const now = new Date();
  const thisMonth = cases?.filter((c) => {
    const d = new Date(c.created_at);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length ?? 0;

  // Mis casos asignados
  const myCases = cases?.filter((c) => c.assigned_to === user!.id).length ?? 0;

  const hora = now.getHours();
  const saludo = hora < 12 ? "Buenos días" : hora < 18 ? "Buenas tardes" : "Buenas noches";

  const statsData = [
    { label: "Total Casos", value: total, icon: "📋", color: "#4F8EF7", bg: "rgba(79,142,247,0.12)" },
    { label: "En Solicitud", value: solicitudes, icon: "📥", color: "#4F8EF7", bg: "rgba(79,142,247,0.12)" },
    { label: "En Ejecución", value: ejecucion, icon: "⚡", color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
    { label: "Culminadas", value: culminadas, icon: "✅", color: "#10d9a0", bg: "rgba(16,217,160,0.12)" },
    { label: "Este Mes", value: thisMonth, icon: "📅", color: "#a78bfa", bg: "rgba(124,58,237,0.12)" },
    { label: "Mis Casos", value: myCases, icon: "👤", color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {saludo}, {profile?.full_name?.split(" ")[0] ?? "Usuario"} 👋
          </h1>
          <p className="page-subtitle">
            {new Date().toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "long", day: "numeric" })} · Departamento de IT
          </p>
        </div>
        <Link href="/dashboard/cases/new" className="btn btn-primary" id="new-case-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Nuevo Caso
        </Link>
      </div>

      <div className="stats-grid">
        {statsData.map((stat) => (
          <div key={stat.label} className="stat-card">
            <div className="stat-icon" style={{ background: stat.bg }}>
              <span style={{ fontSize: "20px" }}>{stat.icon}</span>
            </div>
            <div className="stat-value" style={{ color: stat.color }}>{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
        {/* Accesos rápidos */}
        <div className="glass-card card-padding">
          <div className="chart-title">Accesos Rápidos</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {[
              { label: "Ver todos los casos", href: "/dashboard/cases", icon: "📋" },
              { label: "Registrar nuevo caso", href: "/dashboard/cases/new", icon: "➕" },
              { label: "Ver reportes y gráficas", href: "/dashboard/reports", icon: "📊" },
              ...(profile?.role === "admin" ? [{ label: "Gestionar usuarios", href: "/admin/users", icon: "👥" }] : []),
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: "flex", alignItems: "center", gap: "12px",
                  padding: "12px 14px", background: "var(--bg-card)",
                  borderRadius: "var(--radius-sm)", border: "1px solid var(--border)",
                  color: "var(--text-primary)", textDecoration: "none",
                  fontSize: "14px", fontWeight: "500",
                  transition: "var(--transition)",
                }}
                className="nav-link"
              >
                <span style={{ fontSize: "18px" }}>{item.icon}</span>
                {item.label}
                <svg style={{ marginLeft: "auto" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </Link>
            ))}
          </div>
        </div>

        {/* Estado actual */}
        <div className="glass-card card-padding">
          <div className="chart-title">Estado Actual de Casos</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[
              { label: "Solicitud", count: solicitudes, total, color: "#4F8EF7" },
              { label: "En Ejecución", count: ejecucion, total, color: "#f59e0b" },
              { label: "Culminada", count: culminadas, total, color: "#10d9a0" },
            ].map((item) => (
              <div key={item.label}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{item.label}</span>
                  <span style={{ fontSize: "13px", fontWeight: "600", color: item.color }}>{item.count}</span>
                </div>
                <div style={{ height: "6px", background: "var(--border)", borderRadius: "999px", overflow: "hidden" }}>
                  <div style={{
                    height: "100%",
                    width: item.total > 0 ? `${(item.count / item.total) * 100}%` : "0%",
                    background: item.color, borderRadius: "999px",
                    transition: "width 0.8s cubic-bezier(0.4, 0, 0.2, 1)",
                  }} />
                </div>
              </div>
            ))}
            {total === 0 && (
              <div className="empty-state" style={{ padding: "20px 0" }}>
                <div className="empty-state-text">No hay casos registrados</div>
                <div className="empty-state-sub">Crea el primer caso para comenzar</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
