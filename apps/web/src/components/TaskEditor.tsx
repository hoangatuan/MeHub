import { useEffect, useState } from "react";
import { api } from "../api";

type Task = {
  id: string;
  title: string;
  description: string | null;
  projectId: string | null;
  priority: string;
  dueDate: string | null;
  status: string;
};

export function TaskEditor(props: {
  task: Task;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(props.task.title);
  const [description, setDescription] = useState(props.task.description ?? "");
  const [projectId, setProjectId] = useState(props.task.projectId ?? "");
  const [priority, setPriority] = useState(props.task.priority);
  const [dueDate, setDueDate] = useState(props.task.dueDate ?? "");
  const [projects, setProjects] = useState<Array<{ id: string; title: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void api<{ projects: Array<{ id: string; title: string }> }>("/api/projects").then((d) =>
      setProjects(d.projects),
    );
  }, []);

  const save = async () => {
    try {
      await api(`/api/tasks/${props.task.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title,
          description: description || null,
          projectId: projectId || null,
          priority,
          dueDate: dueDate || null,
        }),
      });
      props.onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    }
  };

  return (
    <div className="modal-backdrop" onClick={props.onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="panel-title">Edit task</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={props.onClose}>
            Close
          </button>
        </div>
        <div className="field">
          <label>Title</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label>Description</label>
          <textarea className="textarea" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="field">
          <label>Project</label>
          <select className="input" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">Inbox</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Deadline</label>
          <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
        <div className="field">
          <label>Priority</label>
          <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="none">None</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        {error && <p className="error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={props.onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={() => void save()}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
