"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CaseStatus } from "@/lib/types";
import Link from "next/link";

interface Subtask {
  id: string;
  description: string;
  completed: boolean;
}

interface Props {
  caseData: any;
  userRole: string;
  currentUserId: string;
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "Culminada"
      ? "badge badge-culminada"
      : status === "En Ejecución"
      ? "badge badge-ejecucion"
      : "badge badge-solicitud";
  const color = status === "Culminada" ? "#10d9a0" : status === "En Ejecución" ? "#f59e0b" : "#4F8EF7";
  return (
    <span className={cls}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: color, display: "inline-block" }} />
      {status}
    </span>
  );
}

export default function CaseDetailClient({ caseData, userRole, currentUserId }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<CaseStatus>(caseData.status);
  const [subtasks, setSubtasks] = useState<Subtask[]>(caseData.subtasks ?? []);
  const [newSubtasks, setNewSubtasks] = useState<string[]>([]);
  const [newSubtaskInput, setNewSubtaskInput] = useState("");
  const [closureObservation, setClosureObservation] = useState(caseData.closure_observation || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    setSaving(true);
    setError("");
    const supabase = createClient();
    const updateData: any = { status, updated_at: new Date().toISOString() };
    if (status === "Culminada") {
      updateData.closure_observation = closureObservation;
    }

    const { error: updateError } = await supabase
      .from("cases")
      .update(updateData)
      .eq("id", caseData.id);

    if (updateError) {
      setError("Error al actualizar: " + updateError.message);
      setSaving(false);
      return;
    }

    // Update subtasks completed status
    for (const st of subtasks) {
      await supabase.from("subtasks").update({ completed: st.completed }).eq("id", st.id);
    }

    // Insert new subtasks
    for (const desc of newSubtasks) {
      await supabase.from("subtasks").insert({
        case_id: caseData.id,
        description: desc,
        completed: false,
      });
    }

    setSaved(true);
    setSaving(false);
    setTimeout(() => { 
      setSaved(false); 
      if (status === "Culminada") {
        router.push("/dashboard/casos-culminados");
      } else {
        router.push("/dashboard/cases"); 
      }
    }, 1500);
  };

  const handleAddNewSubtask = () => {
    if (!newSubtaskInput.trim()) return;
    setNewSubtasks((prev) => [...prev, newSubtaskInput.trim()]);
    setNewSubtaskInput("");
  };

  const toggleSubtask = (id: string) => {
    setSubtasks((s) => s.map((st) => st.id === id ? { ...st, completed: !st.completed } : st));
  };

  const statusOptions: CaseStatus[] = ["Solicitud", "En Ejecución", "Culminada"];

  const InfoRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginBottom: "16px" }}>
      <span style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>{label}</span>
      <span style={{ fontSize: "14px", color: "var(--text-primary)" }}>{value}</span>
    </div>
  );

  return (
    <>
      <div className="page-header">
        <div>
          <Link href="/dashboard/cases" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: "13px", display: "inline-flex", alignItems: "center", gap: "4px", marginBottom: "8px" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            Volver a Casos
          </Link>
          <h1 className="page-title">
            Detalle del Caso
          </h1>
          <p className="page-subtitle">
            Creado el {new Date(caseData.created_at).toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" })}
            {caseData.updated_at !== caseData.created_at && ` · Actualizado: ${new Date(caseData.updated_at).toLocaleDateString("es-ES")}`}
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "20px", alignItems: "start" }}>
        {/* Info principal */}
        <div className="glass-card card-padding">
          <InfoRow label="Empresa" value={(caseData.companies as any)?.name || "—"} />
          <InfoRow label="Departamento" value={(caseData.departments as any)?.name || "—"} />
          <InfoRow label="Solicitante" value={<strong>{caseData.requester_name}</strong>} />
          <InfoRow label="Asignado a" value={
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div style={{
                width: 28, height: 28, borderRadius: "50%",
                background: "linear-gradient(135deg, var(--accent), #7c3aed)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "11px", fontWeight: "700", color: "white"
              }}>
                {(caseData.profiles as any)?.full_name?.split(" ").map((n: string) => n[0]).slice(0,2).join("").toUpperCase() || "?"}
              </div>
              {(caseData.profiles as any)?.full_name || "Sin asignar"}
            </div>
          } />

          <div style={{ marginTop: "4px" }}>
            <div style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "8px" }}>Descripción</div>
            <p style={{ fontSize: "14px", color: "var(--text-secondary)", lineHeight: "1.7", background: "var(--bg-card)", padding: "14px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
              {caseData.description}
            </p>
          </div>

          {subtasks.length > 0 && (
            <div style={{ marginTop: "20px" }}>
              <div style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "8px" }}>
                Subtareas ({subtasks.filter((s) => s.completed).length}/{subtasks.length} completadas)
              </div>
              <div className="subtask-list">
                {subtasks.map((st) => (
                  <div key={st.id} className="subtask-item" style={{ cursor: "pointer" }} onClick={() => toggleSubtask(st.id)}>
                    <input
                      type="checkbox"
                      checked={st.completed}
                      onChange={() => toggleSubtask(st.id)}
                      onClick={(e) => e.stopPropagation()}
                      id={`subtask-${st.id}`}
                    />
                    <span className={`subtask-item-text ${st.completed ? "completed" : ""}`}>
                      {st.description}
                    </span>
                  </div>
                ))}
                {newSubtasks.map((desc, i) => (
                  <div key={`new-${i}`} className="subtask-item" style={{ opacity: 0.7 }}>
                    <input type="checkbox" disabled />
                    <span className="subtask-item-text">{desc}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: "8px" }}>
                <div style={{ height: "4px", background: "var(--border)", borderRadius: "999px", overflow: "hidden" }}>
                  <div style={{
                    height: "100%",
                    width: `${(subtasks.filter((s) => s.completed).length / subtasks.length) * 100}%`,
                    background: "var(--success)", borderRadius: "999px",
                    transition: "width 0.4s ease"
                  }} />
                </div>
              </div>
            </div>
          )}

          {status !== "Culminada" && (
            <div style={{ marginTop: "20px" }}>
              <div style={{ fontSize: "11px", fontWeight: "600", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "8px" }}>
                Agregar Subtarea
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Descripción de la subtarea..."
                  value={newSubtaskInput}
                  onChange={(e) => setNewSubtaskInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddNewSubtask()}
                />
                <button className="btn btn-secondary" onClick={handleAddNewSubtask} disabled={!newSubtaskInput.trim()}>
                  Añadir
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Panel de cambio de estatus */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="glass-card card-padding">
            <div style={{ fontSize: "13px", fontWeight: "700", marginBottom: "16px", color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Cambiar Estatus
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {statusOptions.map((opt) => {
                const isSelected = status === opt;
                const color = opt === "Culminada" ? "#10d9a0" : opt === "En Ejecución" ? "#f59e0b" : "#4F8EF7";
                return (
                  <button
                    key={opt}
                    id={`status-${opt.replace(/\s+/g, "-").toLowerCase()}`}
                    onClick={() => setStatus(opt)}
                    style={{
                      padding: "12px 16px",
                      borderRadius: "var(--radius-sm)",
                      border: isSelected ? `1px solid ${color}40` : "1px solid var(--border)",
                      background: isSelected ? `${color}15` : "var(--bg-card)",
                      color: isSelected ? color : "var(--text-secondary)",
                      fontWeight: isSelected ? "700" : "500",
                      fontSize: "14px",
                      cursor: "pointer",
                      transition: "var(--transition)",
                      textAlign: "left",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      fontFamily: "inherit",
                    }}
                  >
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: isSelected ? color : "var(--border)", flexShrink: 0 }} />
                    {opt}
                    {isSelected && <svg style={{ marginLeft: "auto" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>}
                  </button>
                );
              })}
            </div>

            {status === "Culminada" && (
              <div style={{ marginTop: "20px" }}>
                <div style={{ fontSize: "13px", fontWeight: "700", marginBottom: "8px", color: "var(--text-secondary)" }}>
                  Observaciones del cierre
                </div>
                <textarea
                  className="form-input"
                  rows={4}
                  placeholder="Detalla cómo se solucionó o se cerró el caso..."
                  value={closureObservation}
                  onChange={(e) => setClosureObservation(e.target.value)}
                  style={{ resize: "vertical", width: "100%" }}
                />
              </div>
            )}

            <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {error && <div className="alert alert-error" style={{ margin: 0 }}>{error}</div>}
              {saved && <div className="alert alert-success" style={{ margin: 0 }}>✅ Guardado. Redirigiendo...</div>}
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving || saved}
                id="save-status-btn"
                style={{ justifyContent: "center" }}
              >
                {saving ? <><span className="loading-spinner" style={{ width: 16, height: 16 }} /> Guardando...</> : "Guardar Cambios"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
