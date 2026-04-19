"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Company, Department, Profile } from "@/lib/types";

interface Props {
  companies: Company[];
  departments: Department[];
  profiles: Profile[];
  currentUserId: string;
}

interface SubtaskInput {
  id: string;
  description: string;
}

export default function NewCaseClient({ companies, departments, profiles, currentUserId }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    company_id: "",
    department_id: "",
    requester_name: "",
    description: "",
    assigned_to: currentUserId,
    status: "Solicitud",
  });

  const [subtasks, setSubtasks] = useState<SubtaskInput[]>([]);
  const [newSubtask, setNewSubtask] = useState("");

  const filteredDepartments = departments.filter(
    (d) => d.company_id === form.company_id
  );

  const setField = (key: string, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const addSubtask = () => {
    if (!newSubtask.trim()) return;
    setSubtasks((s) => [...s, { id: crypto.randomUUID(), description: newSubtask.trim() }]);
    setNewSubtask("");
  };

  const removeSubtask = (id: string) =>
    setSubtasks((s) => s.filter((st) => st.id !== id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company_id || !form.department_id || !form.requester_name || !form.description) {
      setError("Por favor completa todos los campos requeridos.");
      return;
    }
    setError("");
    setLoading(true);

    const supabase = createClient();

    const { data: caseData, error: caseError } = await supabase
      .from("cases")
      .insert({
        company_id: form.company_id,
        department_id: form.department_id,
        requester_name: form.requester_name,
        description: form.description,
        assigned_to: form.assigned_to,
        status: form.status,
      })
      .select("id")
      .single();

    if (caseError || !caseData) {
      setError("Error al crear el caso: " + caseError?.message);
      setLoading(false);
      return;
    }

    if (subtasks.length > 0) {
      await supabase.from("subtasks").insert(
        subtasks.map((st) => ({
          case_id: caseData.id,
          description: st.description,
          completed: false,
        }))
      );
    }

    setSuccess(true);
    setTimeout(() => router.push("/dashboard/cases"), 1200);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Nuevo Caso</h1>
          <p className="page-subtitle">Registra una nueva actividad o solicitud del departamento IT</p>
        </div>
      </div>

      <div className="glass-card card-padding" style={{ maxWidth: "780px" }}>
        {error && <div className="alert alert-error">{error}</div>}
        {success && (
          <div className="alert alert-success">
            ✅ Caso creado exitosamente. Redirigiendo...
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Empresa y Departamento */}
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="company_id">Empresa *</label>
              <select
                id="company_id"
                className="form-select"
                value={form.company_id}
                onChange={(e) => {
                  setField("company_id", e.target.value);
                  setField("department_id", "");
                }}
                required
              >
                <option value="">Selecciona empresa...</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="department_id">Departamento *</label>
              <select
                id="department_id"
                className="form-select"
                value={form.department_id}
                onChange={(e) => setField("department_id", e.target.value)}
                required
                disabled={!form.company_id}
              >
                <option value="">
                  {form.company_id ? "Selecciona departamento..." : "Primero selecciona empresa"}
                </option>
                {filteredDepartments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Solicitante */}
          <div className="form-group">
            <label className="form-label" htmlFor="requester_name">Nombre y Apellido del Solicitante *</label>
            <input
              id="requester_name"
              type="text"
              className="form-input"
              placeholder="Ej: María González"
              value={form.requester_name}
              onChange={(e) => setField("requester_name", e.target.value)}
              required
            />
          </div>

          {/* Descripción */}
          <div className="form-group">
            <label className="form-label" htmlFor="description">Descripción de la Actividad *</label>
            <textarea
              id="description"
              className="form-textarea"
              placeholder="Describe detalladamente la actividad o solicitud..."
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              rows={4}
              required
            />
          </div>

          {/* Subtareas */}
          <div className="form-group">
            <label className="form-label">Subtareas (opcional)</label>
            <div className="subtask-list">
              {subtasks.map((st) => (
                <div key={st.id} className="subtask-item">
                  <span style={{ fontSize: "16px" }}>☐</span>
                  <span className="subtask-item-text">{st.description}</span>
                  <button
                    type="button"
                    onClick={() => removeSubtask(st.id)}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "var(--danger)", padding: "2px", display: "flex" }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
              <input
                type="text"
                className="form-input"
                placeholder="Agregar subtarea..."
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSubtask())}
                id="subtask-input"
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={addSubtask}
                disabled={!newSubtask.trim()}
                id="add-subtask-btn"
              >
                + Agregar
              </button>
            </div>
          </div>

          <div className="divider" />

          {/* Asignado y Estatus */}
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="assigned_to">Asignado a *</label>
              <select
                id="assigned_to"
                className="form-select"
                value={form.assigned_to}
                onChange={(e) => setField("assigned_to", e.target.value)}
                required
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}{p.id === currentUserId ? " (Yo)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="status">Estatus Inicial *</label>
              <select
                id="status"
                className="form-select"
                value={form.status}
                onChange={(e) => setField("status", e.target.value)}
              >
                <option value="Solicitud">Solicitud</option>
                <option value="En Ejecución">En Ejecución</option>
                <option value="Culminada">Culminada</option>
              </select>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "8px" }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => router.back()}
              id="cancel-case-btn"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || success}
              id="submit-case-btn"
            >
              {loading ? (
                <><span className="loading-spinner" style={{ width: 16, height: 16 }} /> Guardando...</>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                  Guardar Caso
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
