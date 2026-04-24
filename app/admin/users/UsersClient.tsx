"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface Profile {
  id: string;
  full_name: string;
  role: string;
  created_at: string;
}

interface Props {
  profiles: Profile[];
}

export default function UsersClient({ profiles: initialProfiles }: Props) {
  const [profiles, setProfiles] = useState(initialProfiles);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingUser, setEditingUser] = useState<Profile | null>(null);
  const [editRole, setEditRole] = useState("member");
  const [savingEdit, setSavingEdit] = useState(false);

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "member",
  });

  const setField = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Error al crear el usuario");
        setLoading(false);
        return;
      }

      setSuccess(`Usuario "${form.full_name}" creado exitosamente.`);
      setProfiles((p) => [...p, data.profile]);
      setForm({ full_name: "", email: "", password: "", role: "member" });
      setLoading(false);
      setTimeout(() => { setShowModal(false); setSuccess(""); }, 2000);
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
      setLoading(false);
    }
  };

  const getRoleBadge = (role: string) => {
    if (role === "admin") return <span className="badge badge-admin">Administrador</span>;
    return <span className="badge badge-member">Especialista IT</span>;
  };

  const handleEditRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setSavingEdit(true);
    setError("");

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ role: editRole })
      .eq("id", editingUser.id);

    if (updateError) {
      setError("Error al actualizar el rol: " + updateError.message);
      setSavingEdit(false);
      return;
    }

    setSuccess(`Rol de "${editingUser.full_name}" actualizado.`);
    setProfiles((p) => p.map(u => u.id === editingUser.id ? { ...u, role: editRole } : u));
    setSavingEdit(false);
    setTimeout(() => { setEditingUser(null); setSuccess(""); }, 1500);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Gestión de Usuarios</h1>
          <p className="page-subtitle">{profiles.length} usuarios registrados en el sistema</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)} id="new-user-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>
          Crear Usuario
        </button>
      </div>

      <div className="glass-card" style={{ overflow: "hidden" }}>
        {profiles.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <div className="empty-state-text">No hay usuarios registrados</div>
            <div className="empty-state-sub">Crea el primer usuario del departamento IT</div>
          </div>
        ) : (
          <div className="table-wrapper" style={{ border: "none", borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nombre Completo</th>
                  <th>Rol</th>
                  <th>Miembro desde</th>
                  <th style={{ width: "100px", textAlign: "right" }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map((p, i) => (
                  <tr key={p.id}>
                    <td style={{ color: "var(--text-muted)", fontSize: "12px" }}>#{i + 1}</td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div style={{
                          width: 36, height: 36, borderRadius: "50%",
                          background: p.role === "admin"
                            ? "linear-gradient(135deg, #7c3aed, #4F8EF7)"
                            : "linear-gradient(135deg, var(--accent), #10d9a0)",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: "13px", fontWeight: "700", color: "white", flexShrink: 0,
                        }}>
                          {p.full_name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: "600", fontSize: "14px" }}>{p.full_name}</div>
                        </div>
                      </div>
                    </td>
                    <td>{getRoleBadge(p.role)}</td>
                    <td style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                      {new Date(p.created_at).toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" })}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button 
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditingUser(p);
                          setEditRole(p.role);
                        }}
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal crear usuario */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Crear Nuevo Usuario</h2>
              <button
                onClick={() => setShowModal(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex" }}
                id="close-modal-btn"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">✅ {success}</div>}

            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label" htmlFor="new-full-name">Nombre Completo *</label>
                <input id="new-full-name" type="text" className="form-input" placeholder="Ej: Carlos Rodríguez" value={form.full_name} onChange={(e) => setField("full_name", e.target.value)} required />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="new-email">Correo Electrónico *</label>
                <input id="new-email" type="email" className="form-input" placeholder="carlos@merueq.com" value={form.email} onChange={(e) => setField("email", e.target.value)} required />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="new-password">Contraseña Temporal *</label>
                <input id="new-password" type="password" className="form-input" placeholder="Mínimo 8 caracteres" value={form.password} onChange={(e) => setField("password", e.target.value)} required minLength={8} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="new-role">Rol *</label>
                <select id="new-role" className="form-select" value={form.role} onChange={(e) => setField("role", e.target.value)}>
                  <option value="member">Especialista IT</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "8px" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)} id="cancel-user-btn">
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={loading} id="submit-user-btn">
                  {loading ? <><span className="loading-spinner" style={{ width: 16, height: 16 }} /> Creando...</> : "Crear Usuario"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal editar usuario */}
      {editingUser && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setEditingUser(null)}>
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Editar Usuario</h2>
              <button
                onClick={() => setEditingUser(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", display: "flex" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">✅ {success}</div>}

            <form onSubmit={handleEditRole}>
              <div className="form-group">
                <label className="form-label">Nombre Completo</label>
                <input type="text" className="form-input" value={editingUser.full_name} disabled style={{ opacity: 0.7 }} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="edit-role">Rol *</label>
                <select id="edit-role" className="form-select" value={editRole} onChange={(e) => setEditRole(e.target.value)}>
                  <option value="member">Especialista IT</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "16px" }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingUser(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingEdit || (editingUser.role === editRole && !success)}>
                  {savingEdit ? <><span className="loading-spinner" style={{ width: 16, height: 16 }} /> Guardando...</> : "Guardar Cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
