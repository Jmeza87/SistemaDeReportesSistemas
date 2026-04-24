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

export default function CasosCulminadosClient({ initialCases, profiles, currentUserId, currentPage, totalPages, totalCount }: Props) {
  const [filterAssigned, setFilterAssigned] = useState("all");
  const [filterCompany, setFilterCompany] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = initialCases.filter((c) => {
    if (filterAssigned !== "all" && c.assigned_to !== filterAssigned) return false;
    if (filterCompany !== "all" && (c.companies as any)?.name !== filterCompany) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !c.requester_name.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q) &&
        !(c.profiles as any)?.full_name?.toLowerCase().includes(q) &&
        !(c.closure_observation || "").toLowerCase().includes(q)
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
          <h1 className="page-title">Casos Culminados</h1>
          <p className="page-subtitle">{totalCount} casos culminados registrados · {filtered.length} en esta página</p>
        </div>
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
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-text">No se encontraron casos culminados</div>
            <div className="empty-state-sub">Ajusta los filtros o verifica más tarde</div>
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
                  <th>Fecha Cierre</th>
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
                    <td style={{ maxWidth: "250px" }}>
                      <div style={{
                        overflow: "hidden", textOverflow: "ellipsis",
                        display: "-webkit-box", WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical", fontSize: "13px",
                        color: "var(--text-secondary)"
                      }}>
                        {c.description}
                      </div>
                      {c.closure_observation && (
                        <div style={{ fontSize: "11px", color: "var(--success)", marginTop: "4px", fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          ✓ {c.closure_observation}
                        </div>
                      )}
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
                    <td style={{ fontSize: "12px", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                      {new Date(c.updated_at).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" })}
                    </td>
                    <td>
                      <Link
                        href={`/dashboard/cases/${c.id}`}
                        className="btn btn-secondary btn-sm"
                        id={`view-case-${c.id}`}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        Ver Detalle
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
              <Link href={`/dashboard/casos-culminados?page=${currentPage - 1}`} className="btn btn-secondary btn-sm">
                &larr; Anterior
              </Link>
            ) : (
              <button className="btn btn-secondary btn-sm" disabled style={{ opacity: 0.5 }}>
                &larr; Anterior
              </button>
            )}
            
            {currentPage < totalPages ? (
              <Link href={`/dashboard/casos-culminados?page=${currentPage + 1}`} className="btn btn-secondary btn-sm">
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
