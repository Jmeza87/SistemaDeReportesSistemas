"use client";

import { useState, useMemo } from "react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line, AreaChart, Area,
} from "recharts";
import * as XLSX from "xlsx";

interface Profile { id: string; full_name: string; }

interface Props {
  cases: any[];
  profiles: Profile[];
}

const STATUS_COLORS: Record<string, string> = {
  "Solicitud": "#4F8EF7",
  "En Ejecución": "#f59e0b",
  "Culminada": "#10d9a0",
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "10px 14px" }}>
      {label && <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ fontSize: "13px", fontWeight: "600", color: p.color || p.fill }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

export default function ReportsClient({ cases, profiles }: Props) {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [filterMember, setFilterMember] = useState("all");

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      const d = new Date(c.created_at);
      if (dateFrom && d < new Date(dateFrom)) return false;
      if (dateTo && d > new Date(dateTo + "T23:59:59")) return false;
      if (filterMember !== "all" && c.assigned_to !== filterMember) return false;
      return true;
    });
  }, [cases, dateFrom, dateTo, filterMember]);

  // Datos por estatus
  const byStatus = useMemo(() => {
    const counts: Record<string, number> = { "Solicitud": 0, "En Ejecución": 0, "Culminada": 0 };
    filtered.forEach((c) => { if (counts[c.status] !== undefined) counts[c.status]++; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  // Casos por miembro
  const byMember = useMemo(() => {
    const map: Record<string, { name: string; total: number; Solicitud: number; "En Ejecución": number; Culminada: number }> = {};
    filtered.forEach((c) => {
      const name = profiles.find((p) => p.id === c.assigned_to)?.full_name ?? "Sin asignar";
      if (!map[name]) map[name] = { name, total: 0, Solicitud: 0, "En Ejecución": 0, Culminada: 0 };
      map[name].total++;
      if (c.status in map[name]) (map[name] as any)[c.status]++;
    });
    return Object.values(map);
  }, [filtered, profiles]);

  // Tendencia por mes
  const byMonth = useMemo(() => {
    const map: Record<string, number> = {};
    filtered.forEach((c) => {
      const key = new Date(c.created_at).toLocaleDateString("es-ES", { month: "short", year: "2-digit" });
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map).map(([mes, total]) => ({ mes, total })).slice(-12);
  }, [filtered]);

  // Casos por empresa
  const byCompany = useMemo(() => {
    const map: Record<string, number> = {};
    filtered.forEach((c) => {
      const name = c.companies?.name ?? "Sin empresa";
      map[name] = (map[name] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  // Casos por departamento
  const byDepartment = useMemo(() => {
    const map: Record<string, number> = {};
    filtered.forEach((c) => {
      const name = c.departments?.name ?? "Sin departamento";
      map[name] = (map[name] || 0) + 1;
    });
    // Ordenar de mayor a menor para la gráfica
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filtered]);

  const exportExcel = async () => {
    const rows = filtered.map((c) => ({
      "ID": c.id,
      "Empresa": c.companies?.name ?? "",
      "Departamento": c.departments?.name ?? "",
      "Solicitante": c.requester_name,
      "Descripción": c.description,
      "Asignado a": profiles.find((p) => p.id === c.assigned_to)?.full_name ?? "",
      "Estatus": c.status,
      "Subtareas Total": c.subtasks?.length ?? 0,
      "Subtareas Completadas": c.subtasks?.filter((s: any) => s.completed).length ?? 0,
      "Fecha de Creación": new Date(c.created_at).toLocaleDateString("es-ES"),
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Casos IT");

    // Hoja de resumen
    const summaryRows = [
      { "Métrica": "Total de Casos", "Valor": filtered.length },
      { "Métrica": "En Solicitud", "Valor": byStatus.find((s) => s.name === "Solicitud")?.value ?? 0 },
      { "Métrica": "En Ejecución", "Valor": byStatus.find((s) => s.name === "En Ejecución")?.value ?? 0 },
      { "Métrica": "Culminadas", "Valor": byStatus.find((s) => s.name === "Culminada")?.value ?? 0 },
    ];
    const ws2 = XLSX.utils.json_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, ws2, "Resumen");

    const date = new Date().toISOString().split("T")[0];
    XLSX.writeFile(wb, `Reporte_IT_MeruQ_${date}.xlsx`);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reportes y Analítica</h1>
          <p className="page-subtitle">{filtered.length} casos en el período seleccionado</p>
        </div>
        <button className="btn btn-primary" onClick={exportExcel} id="export-excel-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
          Exportar Excel
        </button>
      </div>

      {/* Filtros */}
      <div className="filters-bar" style={{ marginBottom: "24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <label style={{ fontSize: "12px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>Desde</label>
          <input type="date" className="filter-select" style={{ padding: "7px 10px" }} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} id="date-from" />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <label style={{ fontSize: "12px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>Hasta</label>
          <input type="date" className="filter-select" style={{ padding: "7px 10px" }} value={dateTo} onChange={(e) => setDateTo(e.target.value)} id="date-to" />
        </div>
        <select className="filter-select" value={filterMember} onChange={(e) => setFilterMember(e.target.value)} id="filter-member-reports">
          <option value="all">👤 Todos los miembros</option>
          {profiles.map((p) => (<option key={p.id} value={p.id}>{p.full_name}</option>))}
        </select>
        {(dateFrom || dateTo || filterMember !== "all") && (
          <button className="btn btn-secondary btn-sm" onClick={() => { setDateFrom(""); setDateTo(""); setFilterMember("all"); }} id="clear-filters-btn">
            ✕ Limpiar filtros
          </button>
        )}
      </div>

      {/* Stats rápidas */}
      <div className="stats-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
        {[
          { label: "Total", value: filtered.length, color: "#4F8EF7", icon: "📋" },
          { label: "Solicitud", value: byStatus.find((s) => s.name === "Solicitud")?.value ?? 0, color: "#4F8EF7", icon: "📥" },
          { label: "En Ejecución", value: byStatus.find((s) => s.name === "En Ejecución")?.value ?? 0, color: "#f59e0b", icon: "⚡" },
          { label: "Culminadas", value: byStatus.find((s) => s.name === "Culminada")?.value ?? 0, color: "#10d9a0", icon: "✅" },
        ].map((s) => (
          <div key={s.label} className="stat-card">
            <div className="stat-icon" style={{ background: `${s.color}15` }}>
              <span style={{ fontSize: "20px" }}>{s.icon}</span>
            </div>
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card" style={{ marginTop: "20px" }}>
          <div className="empty-state">
            <div className="empty-state-icon">📊</div>
            <div className="empty-state-text">No hay datos en el período seleccionado</div>
            <div className="empty-state-sub">Ajusta los filtros de fecha o crea nuevos casos</div>
          </div>
        </div>
      ) : (
        <div className="charts-grid">
          {/* Gráfica de dona - por estatus */}
          <div className="glass-card card-padding">
            <div className="chart-title">Distribución por Estatus</div>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={byStatus} cx="50%" cy="50%" innerRadius={65} outerRadius={100} paddingAngle={4} dataKey="value"
                     label={({ percent }) => `${((percent || 0) * 100).toFixed(0)}%`}
                     labelLine={false}>
                  {byStatus.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  formatter={(value) => <span style={{ color: "var(--text-secondary)", fontSize: "13px" }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Gráfica de dona - por departamento */}
          <div className="glass-card card-padding">
            <div className="chart-title">Casos por Departamento</div>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={byDepartment} cx="50%" cy="50%" innerRadius={50} outerRadius={100} paddingAngle={2} dataKey="value"
                     label={({ percent }) => (percent || 0) >= 0.05 ? `${((percent || 0) * 100).toFixed(0)}%` : ''}
                     labelLine={false}>
                  {byDepartment.map((entry, index) => {
                    const colors = ["#4F8EF7", "#10d9a0", "#f59e0b", "#a78bfa", "#f43f5e", "#0ea5e9", "#8b5cf6", "#14b8a6"];
                    return <Cell key={entry.name} fill={colors[index % colors.length]} />;
                  })}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  formatter={(value) => <span style={{ color: "var(--text-secondary)", fontSize: "12px" }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Gráfica por empresa */}
          <div className="glass-card card-padding">
            <div className="chart-title">Casos por Empresa</div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={byCompany} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" name="Casos" fill="#4F8EF7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Gráfica por miembro */}
          <div className="glass-card card-padding">
            <div className="chart-title">Casos por Miembro del IT</div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={byMember} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Solicitud" stackId="a" fill="#4F8EF7" radius={[0, 0, 0, 0]} />
                <Bar dataKey="En Ejecución" stackId="a" fill="#f59e0b" />
                <Bar dataKey="Culminada" stackId="a" fill="#10d9a0" radius={[4, 4, 0, 0]} />
                <Legend formatter={(v) => <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{v}</span>} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Tendencia mensual */}
          <div className="glass-card card-padding">
            <div className="chart-title">Tendencia Mensual de Casos</div>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={byMonth} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
                <defs>
                  <linearGradient id="colorCases" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F8EF7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4F8EF7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="total" name="Casos" stroke="#4F8EF7" strokeWidth={2} fill="url(#colorCases)" dot={{ fill: "#4F8EF7", r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </>
  );
}
