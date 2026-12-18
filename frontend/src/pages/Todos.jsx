import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import TodoItem from '../components/TodoItem.jsx';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'To do' },
  { id: 'done', label: 'Done' },
];
const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

export default function Todos() {
  const { user, logout } = useAuth();
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [adding, setAdding] = useState(false);

  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    api
      .listTodos()
      .then((d) => setTodos(d.todos))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    const done = todos.filter((t) => t.completed).length;
    return { all: todos.length, done, active: todos.length - done };
  }, [todos]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = todos.filter((t) => {
      if (filter === 'active' && t.completed) return false;
      if (filter === 'done' && !t.completed) return false;
      if (q && !`${t.title} ${t.description || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    list = [...list];
    if (sort === 'priority') list.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
    if (sort === 'due') list.sort((a, b) => (a.due_date || '9999') .localeCompare(b.due_date || '9999'));
    if (sort === 'newest') list.sort((a, b) => b.id - a.id);
    // finished tasks always sink to the bottom
    return list.sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [todos, filter, search, sort]);

  const run = async (fn) => {
    setError('');
    try {
      return await fn();
    } catch (e) {
      setError(e.message);
      return null;
    }
  };

  const addTodo = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setAdding(true);
    const d = await run(() => api.addTodo({ title, priority, due_date: dueDate || null }));
    setAdding(false);
    if (d) {
      setTodos((prev) => [d.todo, ...prev]);
      setTitle('');
      setDueDate('');
    }
  };

  const toggle = async (id) => {
    const d = await run(() => api.toggleTodo(id));
    if (d) setTodos((prev) => prev.map((t) => (t.id === id ? d.todo : t)));
  };

  const save = async (id, changes) => {
    const d = await run(() => api.updateTodo(id, changes));
    if (d) setTodos((prev) => prev.map((t) => (t.id === id ? d.todo : t)));
    return Boolean(d);
  };

  const remove = async (id) => {
    const d = await run(() => api.deleteTodo(id));
    if (d) setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const clearDone = async () => {
    const d = await run(() => api.clearCompleted());
    if (d) setTodos((prev) => prev.filter((t) => !t.completed));
  };

  const emptyText =
    todos.length === 0
      ? 'No tasks yet. Add your first one above.'
      : search
        ? 'No tasks match your search.'
        : filter === 'done'
          ? 'Nothing is marked done yet.'
          : 'All caught up. Nothing left to do.';

  return (
    <div className="page">
      <header className="topbar">
        <h1 className="brand">Taskdesk</h1>
        <div className="topbar-right">
          <span className="muted">{user.name}</span>
          <button className="btn" onClick={logout}>Log out</button>
        </div>
      </header>

      <main className="content">
        <h2 className="greeting">
          {counts.active === 0 ? 'Nothing left to do' : `${counts.active} ${counts.active === 1 ? 'task' : 'tasks'} left to do`}
        </h2>

        <form className="add" onSubmit={addTodo}>
          <input
            className="add-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs doing?"
            aria-label="New task"
            maxLength={255}
          />
          <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Priority">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" />
          <button className="btn primary" disabled={adding || !title.trim()}>Add task</button>
        </form>

        {error && <p className="error banner" role="alert">{error}</p>}

        <div className="toolbar">
          <div className="segmented" role="tablist" aria-label="Filter tasks">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={filter === f.id}
                className={filter === f.id ? 'on' : ''}
                onClick={() => setFilter(f.id)}
              >
                {f.label} <span className="count">{counts[f.id]}</span>
              </button>
            ))}
          </div>
          <input
            type="search"
            className="search"
            placeholder="Search tasks"
            aria-label="Search tasks"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort tasks">
            <option value="newest">Newest first</option>
            <option value="priority">By priority</option>
            <option value="due">By due date</option>
          </select>
        </div>

        {loading ? (
          <p className="empty">Loading your tasks…</p>
        ) : visible.length === 0 ? (
          <p className="empty">{emptyText}</p>
        ) : (
          <ul className="list">
            {visible.map((t) => (
              <TodoItem key={t.id} todo={t} onToggle={toggle} onSave={save} onDelete={remove} />
            ))}
          </ul>
        )}

        {counts.done > 0 && (
          <div className="list-footer">
            <button className="btn" onClick={clearDone}>Clear {counts.done} completed</button>
          </div>
        )}
      </main>
    </div>
  );
}
