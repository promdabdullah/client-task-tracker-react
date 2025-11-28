/*
ClientTrackerApp.jsx
Single-file React app (default export) for managing clients, tasks, priorities, notes, documents, due-dates and team assignment.

How to run:
1. Create a new React project (Vite recommended):
   npm create vite@latest my-app -- --template react
   cd my-app
   npm install
2. Replace src/App.jsx with this file's contents and ensure Tailwind CSS is set up, or remove Tailwind classes.
3. Start dev server: npm run dev

Features implemented:
- Create / Edit / Delete clients
- Click client to open detailed page (in-panel view)
- Per-client tasks with title, priority, due date, notes, assigned team members
- Upload documents (stored as base64 in localStorage)
- Team assignment section (add team member names)
- Search & filter (by priority / due date)
- Import / Export JSON backup
- Persistence in localStorage

Notes:
- No authentication — anyone with access can edit.
- Documents are stored in localStorage as data URLs (suitable for small files).
*/

import React, { useEffect, useState } from "react";

const PRIORITIES = ["Low", "Medium", "High", "Critical"];

export default function App() {
  const [clients, setClients] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ct_clients_v1")) || [];
    } catch (e) {
      return [];
    }
  });
  const [selectedClientId, setSelectedClientId] = useState(null);
  const [query, setQuery] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterDueBefore, setFilterDueBefore] = useState("");

  useEffect(() => {
    localStorage.setItem("ct_clients_v1", JSON.stringify(clients));
  }, [clients]);

  function addClient() {
    const name = prompt("New client name:");
    if (!name) return;
    const id = Date.now().toString();
    const newClient = {
      id,
      name,
      company: "",
      contact: "",
      notes: "",
      team: [],
      documents: [], // {id,name,dataUrl}
      tasks: [], // {id,title,priority,dueDate,notes,assignees,done}
      createdAt: new Date().toISOString(),
    };
    setClients([newClient, ...clients]);
    setSelectedClientId(id);
  }

  function updateClient(updated) {
    setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  function deleteClient(id) {
    if (!confirm("Delete client and all data?")) return;
    setClients((prev) => prev.filter((c) => c.id !== id));
    if (selectedClientId === id) setSelectedClientId(null);
  }

  function addTeamMember(clientId) {
    const name = prompt("Team member name:");
    if (!name) return;
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId ? { ...c, team: [...c.team, { id: Date.now().toString(), name }] } : c
      )
    );
  }

  function removeTeamMember(clientId, memberId) {
    setClients((prev) =>
      prev.map((c) => (c.id === clientId ? { ...c, team: c.team.filter((m) => m.id !== memberId) } : c))
    );
  }

  function addTask(clientId) {
    const title = prompt("Task title:");
    if (!title) return;
    const task = {
      id: Date.now().toString(),
      title,
      priority: "Medium",
      dueDate: "",
      notes: "",
      assignees: [],
      done: false,
    };
    setClients((prev) => prev.map((c) => (c.id === clientId ? { ...c, tasks: [task, ...c.tasks] } : c)));
  }

  function updateTask(clientId, taskId, patch) {
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId
          ? { ...c, tasks: c.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)) }
          : c
      )
    );
  }

  function removeTask(clientId, taskId) {
    if (!confirm("Delete this task?")) return;
    setClients((prev) => prev.map((c) => (c.id === clientId ? { ...c, tasks: c.tasks.filter((t) => t.id !== taskId) } : c)));
  }

  function uploadDocument(clientId, file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      const doc = { id: Date.now().toString(), name: file.name, dataUrl };
      setClients((prev) => prev.map((c) => (c.id === clientId ? { ...c, documents: [doc, ...c.documents] } : c)));
    };
    reader.readAsDataURL(file);
  }

  function removeDocument(clientId, docId) {
    if (!confirm("Remove document?")) return;
    setClients((prev) => prev.map((c) => (c.id === clientId ? { ...c, documents: c.documents.filter((d) => d.id !== docId) } : c)));
  }

  function exportJSON() {
    const blob = new Blob([JSON.stringify(clients, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clients-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJSON(files) {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (!Array.isArray(data)) throw new Error("Invalid file");
        setClients(data);
        alert("Imported successfully");
      } catch (err) {
        alert("Failed to import: " + err.message);
      }
    };
    reader.readAsText(file);
  }

  const filteredClients = clients.filter((c) => {
    if (query && !(`${c.name} ${c.company} ${c.contact}`.toLowerCase().includes(query.toLowerCase()))) return false;
    if (filterPriority || filterDueBefore) {
      // check tasks
      const passes = c.tasks.some((t) => {
        if (filterPriority && t.priority !== filterPriority) return false;
        if (filterDueBefore && t.dueDate) {
          return new Date(t.dueDate) <= new Date(filterDueBefore);
        }
        return true;
      });
      if (!passes) return false;
    }
    return true;
  });

  const selectedClient = clients.find((c) => c.id === selectedClientId) || null;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold">Client & Task Tracker</h1>
          <div className="flex gap-2">
            <button className="px-3 py-1 rounded bg-indigo-600 text-white" onClick={addClient}>
              + New Client
            </button>
            <button className="px-3 py-1 rounded border" onClick={exportJSON}>
              Export JSON
            </button>
            <label className="px-3 py-1 rounded border cursor-pointer">
              Import
              <input type="file" accept="application/json" className="hidden" onChange={(e) => importJSON(e.target.files)} />
            </label>
          </div>
        </header>

        <section className="grid grid-cols-3 gap-6">
          <aside className="col-span-1 bg-white p-4 rounded shadow">
            <div className="mb-4">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clients..."
                className="w-full p-2 border rounded"
              />
              <div className="flex gap-2 mt-2">
                <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="p-2 border rounded w-full">
                  <option value="">All priorities</option>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <input type="date" value={filterDueBefore} onChange={(e) => setFilterDueBefore(e.target.value)} className="p-2 border rounded" />
              </div>
            </div>

            <div className="space-y-2 max-h-[60vh] overflow-auto">
              {filteredClients.map((c) => (
                <div key={c.id} className={`p-2 rounded border flex justify-between items-center ${selectedClientId === c.id ? "bg-indigo-50 border-indigo-200" : ""}`}>
                  <div className="cursor-pointer" onClick={() => setSelectedClientId(c.id)}>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-sm text-gray-500">{c.company || c.contact}</div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setSelectedClientId(c.id); }} className="text-sm px-2 py-1 border rounded">Open</button>
                    <button onClick={() => deleteClient(c.id)} className="text-sm px-2 py-1 border rounded">Delete</button>
                  </div>
                </div>
              ))}
              {filteredClients.length === 0 && <div className="text-gray-500">No clients</div>}
            </div>
          </aside>

          <main className="col-span-2 bg-white p-4 rounded shadow">
            {!selectedClient && (
              <div className="text-center text-gray-600 py-20">Select a client to view details or create a new client.</div>
            )}

            {selectedClient && (
              <ClientDetail
                client={selectedClient}
                onUpdate={updateClient}
                onAddTeamMember={() => addTeamMember(selectedClient.id)}
                onRemoveTeamMember={(mid) => removeTeamMember(selectedClient.id, mid)}
                onAddTask={() => addTask(selectedClient.id)}
                onUpdateTask={(tid, patch) => updateTask(selectedClient.id, tid, patch)}
                onRemoveTask={(tid) => removeTask(selectedClient.id, tid)}
                onUploadDocument={(file) => uploadDocument(selectedClient.id, file)}
                onRemoveDocument={(docId) => removeDocument(selectedClient.id, docId)}
                onSave={(patch) => updateClient({ ...selectedClient, ...patch })}
              />
            )}
          </main>
        </section>
      </div>
    </div>
  );
}

function ClientDetail({ client, onUpdate, onAddTeamMember, onRemoveTeamMember, onAddTask, onUpdateTask, onRemoveTask, onUploadDocument, onRemoveDocument, onSave }) {
  const [local, setLocal] = useState(client);

  useEffect(() => setLocal(client), [client]);

  function handleField(k, v) {
    setLocal((s) => ({ ...s, [k]: v }));
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-4">
        <div>
          <input className="text-2xl font-semibold" value={local.name} onChange={(e) => handleField("name", e.target.value)} />
          <div className="text-sm text-gray-500">Created: {new Date(local.createdAt).toLocaleString()}</div>
        </div>
        <div className="flex gap-2">
          <button className="px-3 py-1 border rounded" onClick={() => onSave(local)}>Save</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-gray-600">Company / Contact</label>
          <input className="w-full p-2 border rounded" value={local.company} onChange={(e) => handleField("company", e.target.value)} />

          <label className="block text-sm text-gray-600 mt-3">Contact details</label>
          <input className="w-full p-2 border rounded" value={local.contact} onChange={(e) => handleField("contact", e.target.value)} />

          <label className="block text-sm text-gray-600 mt-3">Notes</label>
          <textarea className="w-full p-2 border rounded" value={local.notes} onChange={(e) => handleField("notes", e.target.value)} rows={5} />
        </div>

        <div>
          <section className="mb-4">
            <div className="flex justify-between items-center">
              <h3 className="font-medium">Team</h3>
              <div className="flex gap-2">
                <button className="px-2 py-1 border rounded" onClick={onAddTeamMember}>+ Add</button>
              </div>
            </div>
            <div className="mt-2 space-y-2">
              {local.team.length === 0 && <div className="text-gray-500">No team members</div>}
              {local.team.map((m) => (
                <div key={m.id} className="flex justify-between items-center p-2 border rounded">
                  <div>{m.name}</div>
                  <div className="flex gap-2">
                    <button className="px-2 py-1 border rounded" onClick={() => { const newName = prompt("Edit name", m.name); if (newName) onUpdate({ ...local, team: local.team.map(t => t.id === m.id ? { ...t, name: newName } : t) }); }}>Edit</button>
                    <button className="px-2 py-1 border rounded" onClick={() => onRemoveTeamMember(m.id)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="flex justify-between items-center">
              <h3 className="font-medium">Documents</h3>
              <label className="px-2 py-1 border rounded cursor-pointer">Upload
                <input type="file" className="hidden" onChange={(e) => onUploadDocument(e.target.files?.[0])} />
              </label>
            </div>
            <div className="mt-2 space-y-2 max-h-40 overflow-auto">
              {local.documents.length === 0 && <div className="text-gray-500">No documents</div>}
              {local.documents.map((d) => (
                <div key={d.id} className="flex justify-between items-center p-2 border rounded">
                  <a href={d.dataUrl} target="_blank" rel="noreferrer" className="truncate max-w-xs">{d.name}</a>
                  <div className="flex gap-2">
                    <a href={d.dataUrl} download={d.name} className="px-2 py-1 border rounded">Download</a>
                    <button className="px-2 py-1 border rounded" onClick={() => onRemoveDocument(d.id)}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-medium">Tasks</h2>
          <div className="flex gap-2">
            <button className="px-3 py-1 border rounded" onClick={onAddTask}>+ Task</button>
          </div>
        </div>

        <div className="space-y-3">
          {local.tasks.length === 0 && <div className="text-gray-500">No tasks yet</div>}
          {local.tasks.map((t) => (
            <div key={t.id} className="p-3 border rounded">
              <div className="flex justify-between items-center">
                <div>
                  <input value={t.title} onChange={(e) => onUpdateTask(t.id, { title: e.target.value })} className="text-lg font-medium w-96" />
                  <div className="text-sm text-gray-500">Due: <input type="date" value={t.dueDate} onChange={(e) => onUpdateTask(t.id, { dueDate: e.target.value })} /></div>
                </div>
                <div className="flex gap-2 items-center">
                  <select value={t.priority} onChange={(e) => onUpdateTask(t.id, { priority: e.target.value })} className="p-1 border rounded">
                    {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <label className="flex items-center gap-1"><input type="checkbox" checked={t.done} onChange={(e) => onUpdateTask(t.id, { done: e.target.checked })} /> Done</label>
                  <button className="px-2 py-1 border rounded" onClick={() => { const notes = prompt("Edit task notes", t.notes); if (notes !== null) onUpdateTask(t.id, { notes }); }}>Notes</button>
                  <button className="px-2 py-1 border rounded" onClick={() => { // assign
                    const assignee = prompt("Assign team member name (exact):");
                    if (!assignee) return;
                    const exists = client.team.find(m => m.name === assignee);
                    if (!exists) {
                      if (!confirm("Member not in team. Add them?")) return;
                      // add to team
                      const mid = Date.now().toString();
                      const newTeam = [...client.team, { id: mid, name: assignee }];
                      onSave({ ...client, team: newTeam });
                    }
                    const newAssignees = Array.from(new Set([...(t.assignees || []), assignee]));
                    onUpdateTask(t.id, { assignees: newAssignees });
                  }}>Assign</button>
                  <button className="px-2 py-1 border rounded" onClick={() => onRemoveTask(t.id)}>Delete</button>
                </div>
              </div>
              <div className="mt-2 text-sm text-gray-700">Notes: {t.notes || <span className="text-gray-400">—</span>}</div>
              <div className="mt-1 text-sm text-gray-600">Assignees: {(t.assignees || []).join(", ") || <span className="text-gray-400">—</span>}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
