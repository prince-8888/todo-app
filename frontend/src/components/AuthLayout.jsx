export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="auth">
      <section className="auth-side">
        <h1 className="brand">Taskdesk</h1>
        <p className="auth-pitch">Write it down, set a priority, tick it off.</p>
        <ul className="auth-points">
          <li>Priorities and due dates on every task</li>
          <li>Edit a task in place</li>
          <li>Your list is private to your account</li>
        </ul>
      </section>
      <section className="auth-main">
        <div className="auth-box">
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
          <p className="auth-footer">{footer}</p>
        </div>
      </section>
    </main>
  );
}
