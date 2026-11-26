import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  House,
  ChatCircleText,
  ClockCounterClockwise,
  CreditCard,
  FileText,
  GearSix,
  Image,
  Key,
  LinkSimple,
  List,
  ShieldWarning,
  SignOut,
  UserFocus,
  UsersThree,
  WifiSlash,
} from "@phosphor-icons/react";
import { BrandMark } from "./BrandMark";
import { api, isDesktop } from "../lib/api";
import { isStaff, useAuth } from "../lib/auth";

function Item({ to, icon: I, children, count }: { to: string; icon: typeof House; children: ReactNode; count?: number }) {
  return (
    <NavLink to={to} end={to === "/"} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
      <I size={17} />
      <span>{children}</span>
      {!!count && <span className="count">{count}</span>}
    </NavLink>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="nav-group">
      <div className="nav-group-title">{title}</div>
      {children}
    </div>
  );
}

function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true);
    const b = () => setOn(false);
    window.addEventListener("online", a);
    window.addEventListener("offline", b);
    return () => {
      window.removeEventListener("online", a);
      window.removeEventListener("offline", b);
    };
  }, []);
  return on;
}

export function Shell() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const online = useOnline();
  const staff = isStaff(user);

  useEffect(() => setOpen(false), [loc.pathname]);

  const { data: health } = useQuery({ queryKey: ["health"], queryFn: api.health, refetchInterval: 60_000, retry: false });
  const { data: queue } = useQuery({
    queryKey: ["alerts", "badge", staff],
    queryFn: () => api.alerts.list({ scope: staff ? "queue" : "mine", status: "open", pageSize: 1 }),
    refetchInterval: 60_000,
  });

  const aiDown = health && health.ai !== "ok";

  return (
    <div className="shell">
      <aside className={`sidebar${open ? " open" : ""}`} aria-label="Main navigation">
        <NavLink to="/" className="brand">
          <BrandMark />
          <span>
            FraudGuard
            {isDesktop && <small>Desktop</small>}
          </span>
        </NavLink>

        <div className="nav-group">
          <Item to="/" icon={House}>
            Home
          </Item>
          <Item to="/history" icon={ClockCounterClockwise}>
            History
          </Item>
          <Item to="/intel" icon={ShieldWarning} count={queue?.total}>
            {staff ? "Review queue" : "Alerts"}
          </Item>
          <Item to="/reports" icon={FileText}>
            Reports
          </Item>
        </div>
        <Group title="Check">
          <Item to="/messages/sms" icon={ChatCircleText}>
            Message
          </Item>
          <Item to="/messages/otp" icon={Key}>
            One-time code
          </Item>
          <Item to="/messages/links" icon={LinkSimple}>
            Link
          </Item>
          <Item to="/financial/payment" icon={CreditCard}>
            Payment
          </Item>
          <Item to="/media" icon={Image}>
            Photo or video
          </Item>
          <Item to="/social/account" icon={UserFocus}>
            Account
          </Item>
          <Item to="/social/impersonation" icon={UsersThree}>
            Impersonation
          </Item>
        </Group>
        <div className="nav-foot">
          <div className="nav-more">
            <NavLink to="/models">How it works</NavLink>
            <NavLink to="/devices">Get the apps</NavLink>
          </div>
          <div className="nav-me">
            <span className="nav-who">
              <b>{user?.name}</b>
              <small>{user && user.role !== "user" ? user.role : user?.email}</small>
            </span>
            <NavLink to="/settings" className="btn btn-ghost icon-btn" aria-label="Settings" title="Settings">
              <GearSix size={19} />
            </NavLink>
            <button
              className="btn btn-ghost icon-btn"
              aria-label="Sign out"
              title="Sign out"
              onClick={async () => {
                await logout();
                nav("/login");
              }}
            >
              <SignOut size={19} />
            </button>
          </div>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <NavLink to="/" className="brand">
            <BrandMark />
            FraudGuard
          </NavLink>
        </header>
        {(!online || aiDown) && (
          <p className="status-strip" role="status">
            <WifiSlash size={16} />
            {online ? "The analysis service is offline, so checks won't run right now." : "You're offline. Checks need a connection."}
          </p>
        )}
        <main className="content" id="main">
          <Outlet />
        </main>
      </div>
      <nav className="tabbar" aria-label="Quick navigation">
        <NavLink to="/" end>
          <House size={22} />
          Home
        </NavLink>
        <NavLink to="/history">
          <ClockCounterClockwise size={22} />
          History
        </NavLink>
        <NavLink to="/intel">
          <ShieldWarning size={22} />
          Alerts
        </NavLink>
        <button type="button" onClick={() => setOpen(true)}>
          <List size={22} />
          More
        </button>
      </nav>
    </div>
  );
}
