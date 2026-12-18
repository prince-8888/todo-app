import { useState } from 'react';

const todayStr = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function formatDue(due) {
  const [y, m, d] = due.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function TodoItem({ todo, onToggle, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const overdue = todo.due_date && !todo.completed && todo.due_date < todayStr();

  const startEdit = () => {
    setDraft({
      title: todo.title,
      description: todo.description || '',
      priority: todo.priority,
      due_date: todo.due_date || '',
    });
    setEditing(true);
  };

  const save = async (e) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    const ok = await onSave(todo.id, { ...draft, due_date: draft.due_date || null });
    if (ok) setEditing(false);
  };

  if (editing) {
    return (
      <li className={`todo editing p-${todo.priority}`}>
        <form className="edit-form" onSubmit={save}>
          <input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            aria-label="Task title"
            maxLength={255}
            autoFocus
            required
          />
          <textarea
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            placeholder="Notes (optional)"
            rows={2}
          />
          <div className="edit-row">
            <select value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value })} aria-label="Priority">
              <option value="low">Low priority</option>
              <option value="medium">Medium priority</option>
              <option value="high">High priority</option>
            </select>
            <input type="date" value={draft.due_date} onChange={(e) => setDraft({ ...draft, due_date: e.target.value })} aria-label="Due date" />
            <span className="spacer" />
            <button type="button" className="btn" onClick={() => setEditing(false)}>Cancel</button>
            <button className="btn primary">Save changes</button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={`todo p-${todo.priority} ${todo.completed ? 'done' : ''}`}>
      <input
        type="checkbox"
        className="check"
        checked={todo.completed}
        onChange={() => onToggle(todo.id)}
        aria-label={`Mark "${todo.title}" as ${todo.completed ? 'not done' : 'done'}`}
      />
      <div className="todo-body">
        <span className="todo-title">{todo.title}</span>
        {todo.description && <p className="todo-desc">{todo.description}</p>}
        <div className="todo-meta">
          <span className={`tag tag-${todo.priority}`}>{todo.priority}</span>
          {todo.due_date && (
            <span className={`due ${overdue ? 'overdue' : ''}`}>
              {overdue ? 'Overdue: ' : 'Due '}
              {formatDue(todo.due_date)}
            </span>
          )}
        </div>
      </div>
      <div className="todo-actions">
        {confirming ? (
          <>
            <button className="btn danger sm" onClick={() => onDelete(todo.id)}>Delete task</button>
            <button className="btn sm" onClick={() => setConfirming(false)}>Keep</button>
          </>
        ) : (
          <>
            <button className="btn ghost sm" onClick={startEdit}>Edit</button>
            <button className="btn ghost sm" onClick={() => setConfirming(true)}>Delete</button>
          </>
        )}
      </div>
    </li>
  );
}
