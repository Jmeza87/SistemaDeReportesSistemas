"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface Department {
  id: string;
  name: string;
  company_id: string;
  companies?: { name: string };
}

interface Company {
  id: string;
  name: string;
}

export default function DepartamentosClient({ initialDepartments, companies }: { initialDepartments: Department[], companies: Company[] }) {
  const [departments, setDepartments] = useState<Department[]>(initialDepartments);
  const [newName, setNewName] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleCreate = async () => {
    if (!newName.trim() || !selectedCompany) return;
    setSaving(true);
    setError("");
    const supabase = createClient();
    
    const { data, error: insertError } = await supabase
      .from("departments")
      .insert([{ name: newName.trim(), company_id: selectedCompany }])
      .select("*, companies(name)")
      .single();

    if (insertError) {
      setError("Error al crear el departamento: " + insertError.message);
    } else if (data) {
      setDepartments([...departments, data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewName("");
      // No reseteamos selectedCompany por si quiere crear otro depto en la misma empresa
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("¿Estás seguro de eliminar este departamento? Puede haber casos asociados a él.")) return;
    const supabase = createClient();
    const { error: delError } = await supabase.from("departments").delete().eq("id", id);
    if (delError) {
      alert("Error al eliminar: " + delError.message);
    } else {
      setDepartments(departments.filter(d => d.id !== id));
    }
  };

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto" }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestión de Departamentos</h1>
          <p className="page-subtitle">Administra los departamentos disponibles en el sistema</p>
        </div>
      </div>

      <div className="glass-card card-padding" style={{ marginBottom: "24px" }}>
        <h2 style={{ fontSize: "16px", marginBottom: "16px", color: "var(--text-primary)" }}>Nuevo Departamento</h2>
        <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ flex: "1 1 200px" }}>
            <select 
              className="form-select"
              value={selectedCompany}
              onChange={e => setSelectedCompany(e.target.value)}
            >
              <option value="">Selecciona Empresa...</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div style={{ flex: "2 1 300px" }}>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Nombre del departamento..."
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleCreate()}
            />
            {error && <div className="form-error">{error}</div>}
          </div>
          <button 
            className="btn btn-primary" 
            onClick={handleCreate}
            disabled={saving || !newName.trim() || !selectedCompany}
            style={{ flexShrink: 0 }}
          >
            {saving ? "Guardando..." : "Crear Depto."}
          </button>
        </div>
      </div>

      <div className="glass-card" style={{ overflow: "hidden" }}>
        {departments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🏢</div>
            <div className="empty-state-text">No hay departamentos registrados</div>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Departamento</th>
                <th>Empresa</th>
                <th style={{ width: "100px", textAlign: "right" }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {departments.map(dept => (
                <tr key={dept.id}>
                  <td style={{ fontWeight: 500 }}>{dept.name}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{dept.companies?.name || "Sin Empresa"}</td>
                  <td style={{ textAlign: "right" }}>
                    <button 
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(dept.id)}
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
