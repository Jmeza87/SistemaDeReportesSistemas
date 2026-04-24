"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface Company {
  id: string;
  name: string;
}

export default function EmpresasClient({ initialCompanies }: { initialCompanies: Company[] }) {
  const [companies, setCompanies] = useState<Company[]>(initialCompanies);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    setError("");
    const supabase = createClient();
    
    const { data, error: insertError } = await supabase
      .from("companies")
      .insert([{ name: newName.trim() }])
      .select()
      .single();

    if (insertError) {
      setError("Error al crear la empresa: " + insertError.message);
    } else if (data) {
      setCompanies([...companies, data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName("");
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Estás seguro de eliminar esta empresa? Puede haber casos asociados a ella.")) return;
    const supabase = createClient();
    const { error: delError } = await supabase.from("companies").delete().eq("id", id);
    if (delError) {
      alert("Error al eliminar: " + delError.message);
    } else {
      setCompanies(companies.filter(c => c.id !== id));
    }
  };

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestión de Empresas</h1>
          <p className="page-subtitle">Administra las empresas disponibles en el sistema</p>
        </div>
      </div>

      <div className="glass-card card-padding" style={{ marginBottom: "24px" }}>
        <h2 style={{ fontSize: "16px", marginBottom: "16px", color: "var(--text-primary)" }}>Nueva Empresa</h2>
        <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
          <div style={{ flex: 1 }}>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Nombre de la empresa..."
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleCreate()}
            />
            {error && <div className="form-error">{error}</div>}
          </div>
          <button 
            className="btn btn-primary" 
            onClick={handleCreate}
            disabled={saving || !newName.trim()}
          >
            {saving ? "Guardando..." : "Crear Empresa"}
          </button>
        </div>
      </div>

      <div className="glass-card" style={{ overflow: "hidden" }}>
        {companies.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🏢</div>
            <div className="empty-state-text">No hay empresas registradas</div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th style={{ width: "100px", textAlign: "right" }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {companies.map(company => (
                <tr key={company.id}>
                  <td style={{ fontWeight: 500 }}>{company.name}</td>
                  <td style={{ textAlign: "right" }}>
                    <button 
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(company.id)}
                    >
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
