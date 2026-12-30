import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { icons } from "./icons";

const nav = [
  { to: "/today", label: "Today", icon: icons.today },
  { to: "/goals", label: "Goals", icon: icons.goals },
  { to: "/tasks", label: "Tasks", icon: icons.tasks, badge: true },
  { to: "/habits", label: "Habits", icon: icons.habits },
  { to: "/insights", label: "Insights", icon: icons.insights },
];

export function Shell(props: {
  children: ReactNode;
  openCount: number;
  connected: boolean;
  onCapture: () => void;
  onSettings: () => void;
}) {
  return (
    <div className="app">
      <aside className="sidebar" aria-label="Primary">
        <div className="brand">
          <div className="brand-mark">{icons.logo}</div>
          <span>MeHub</span>
        </div>
        <button className="btn-capture" type="button" onClick={props.onCapture}>
          <span>+ Quick capture</span>
          <span className="plus-box" aria-hidden="true">
            {icons.plus}
          </span>
        </button>
        <div className="nav-section-label">Workspace</div>
        <nav className="nav">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? "active" : "")}>
              {n.icon}
              <span>{n.label}</span>
              {n.badge && props.openCount > 0 ? <span className="badge">{props.openCount}</span> : null}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="motto">
            <div className="spark">{icons.spark}</div>
            <div>Small steps, every day. Make time for what matters.</div>
          </div>
          <div className="sidebar-settings">
            <span>mehub.local · {props.connected ? "connected" : "offline"}</span>
            <button type="button" aria-label="Settings" onClick={props.onSettings}>
              {icons.settings}
            </button>
          </div>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar phone-only">
          <div className="brand">
            <div className="brand-mark">{icons.logo}</div>
            <span>MeHub</span>
          </div>
          <div className="topbar-actions">
            <button type="button" className="icon-btn" aria-label="Quick capture" onClick={props.onCapture}>
              {icons.plus}
            </button>
            <button type="button" className="icon-btn" aria-label="Settings" onClick={props.onSettings}>
              {icons.settings}
            </button>
          </div>
        </header>
        <main className="main">{props.children}</main>
        <nav className="bottom-nav" aria-label="Phone">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? "active" : "")}>
              {n.icon}
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
