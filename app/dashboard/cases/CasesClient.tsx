"use client";

import { useState } from "react";
import Link from "next/link";
import { Case, Profile } from "@/lib/types";

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  initialCases: any[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  profiles: any[];
  currentUserId: string;
  currentPage: number;
  totalPages: number;
  totalCount: number;
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "Culminada"
      ? "badge badge-culminada"
      : status === "En Ejecución"
      ? "badge badge-ejecucion"
      : "badge badge-solicitud";

  const dot = (
    <span
      style={{
        width: 6, height: 6, borderRadius: "50%",
        background: status === "Culminada" ? "#10d9a0" : status === "En Ejecución" ? "#f59e0b" : "#4F8EF7",
        display: "inline-block",
      }}
    />
  );

  return <span className={cls}>{dot} {status}</span>;
}

export default function CasesClientPage({ initialCases, profiles, currentUserId, currentPage, totalPages, totalCount }: Props) {
  const [filterAssigned, setFilterAssigned] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCompany, setFilterCompany] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = initialCases.filter((c) => {
    if (filterAssigned !== "all" && c.assigned_to !== filterAssigned) return false;
    if (filterStatus !== "all" && c.status !== filterStatus) return false;
    if (filterCompany !== "all" && (c.companies as any)?.name !== filterCompany) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !c.requester_name.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q) &&
        !(c.profiles as any)?.full_name?.toLowerCase().includes(q)
      )
        return false;
    }
    return true;
  });

  const companies = [...new Set(initialCases.map((c) => (c.companies as any)?.name).filter(Boolean))];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Casos</h1>
          <p className="page-subtitle">{totalCount} casos activos registrados · {filtered.length} en esta página</p>
        </div>
        <Link href="/dashboard/cases/new" className="btn btn-primary" id="new-case-from-list">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Nuevo Caso
        </Link>
      </div>

      {/* Filtros */}
      <div className="filters-bar">
        <input
          type="text"
          placeholder="🔍 Buscar casos..."
          className="form-input"
          style={{ maxWidth: "240px", padding: "8px 12px", fontSize: "13px" }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          id="search-cases"
        />

        <select
          className="filter-select"
          value={filterAssigned}
          onChange={(e) => setFilterAssigned(e.target.value)}
          id="filter-assigned"
        >
          <option value="all">👤 Todos los miembros</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>{p.full_name}</option>
          ))}
        </select>

        <select
          className="filter-select"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          id="filter-status"
        >
          <option value="all">📌 Todos los estatus</option>
          <option value="Solicitud">Solicitud</option>
          <option value="En Ejecución">En Ejecución</option>
        </select>

        <select
          className="filter-select"
          value={filterCompany}
          onChange={(e) => setFilterCompany(e.target.value)}
          id="filter-company"
        >
          <option value="all">🏢 Todas las empresas</option>
          {companies.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Tabla */}
      <div className="glass-card" style={{ overflow: "hidden" }}>
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📭</div>
            <div className="empty-state-text">No se encontraron casos</div>
            <div className="empty-state-sub">Ajusta los filtros o crea un nuevo caso</div>
          </div>
        ) : (
          <div className="table-wrapper" style={{ border: "none", borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Solicitante</th>
                  <th>Empresa / Depto.</th>
                  <th>Descripción</th>
                  <th>Asignado a</th>
                  <th>Subtareas</th>
                  <th>Estatus</th>
                  <th>Fecha</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => (
                  <tr key={c.id}>
                    <td style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                      #{String(i + 1).padStart(3, "0")}
                    </td>
                    <td style={{ fontWeight: "600" }}>{c.requester_name}</td>
                    <td>
                      <div style={{ fontSize: "13px", fontWeight: "600" }}>{(c.companies as any)?.name}</div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{(c.departments as any)?.name}</div>
                    </td>
                    <td style={{ maxWidth: "200px" }}>
                      <div style={{
                        overflow: "hidden", textOverflow: "ellipsis",
                        display: "-webkit-box", WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical", fontSize: "13px",
                        color: "var(--text-secondary)"
                      }}>
                        {c.description}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: "50%",
                          background: "linear-gradient(135deg, var(--accent), #7c3aed)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: "11px", fontWeight: "700", color: "white", flexShrink: 0
                        }}>
                          {(c.profiles as any)?.full_name?.split(" ").map((n: string) => n[0]).slice(0,2).join("").toUpperCase() || "?"}
                        </div>
                        <span style={{ fontSize: "13px" }}>{(c.profiles as any)?.full_name || "Sin asignar"}</span>
                      </div>
                    </td>
                    <td>
                      {(c.subtasks as any[])?.length > 0 ? (
                        <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                          {(c.subtasks as any[]).filter((s: any) => s.completed).length}/{(c.subtasks as any[]).length}
                        </span>
                      ) : (
                        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>—</span>
                      )}
                    </td>
                    <td><StatusBadge status={c.status} /></td>
                    <td style={{ fontSize: "12px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                      {new Date(c.created_at).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td>
                      <Link
                        href={`/dashboard/cases/${c.id}`}
                        className="btn btn-secondary btn-sm"
                        id={`edit-case-${c.id}`}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px" }}>
          <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            Página {currentPage} de {totalPages}
          </span>
          <div style={{ display: "flex", gap: "8px" }}>
            {currentPage > 1 ? (
              <Link href={`/dashboard/cases?page=${currentPage - 1}`} className="btn btn-secondary btn-sm">
                &larr; Anterior
              </Link>
            ) : (
              <button className="btn btn-secondary btn-sm" disabled style={{ opacity: 0.5 }}>
                &larr; Anterior
              </button>
            )}
            
            {currentPage < totalPages ? (
              <Link href={`/dashboard/cases?page=${currentPage + 1}`} className="btn btn-secondary btn-sm">
                Siguiente &rarr;
              </Link>
            ) : (
              <button className="btn btn-secondary btn-sm" disabled style={{ opacity: 0.5 }}>
                Siguiente &rarr;
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
