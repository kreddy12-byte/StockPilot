import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { ArrowLeftRight, Boxes, History, LayoutDashboard, LogOut, Menu, Package, Tags, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import Button from "./ui/Button.jsx";

const links = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/products", label: "Products", icon: Package },
  { to: "/categories", label: "Categories", icon: Tags },
  { to: "/stock", label: "Stock", icon: ArrowLeftRight },
  { to: "/movements", label: "Movements", icon: History },
];

function titleFor(pathname) {
  if (pathname === "/") return "Overview";
  if (pathname === "/products/new") return "New product";
  if (pathname.endsWith("/edit")) return "Edit product";
  if (pathname.startsWith("/products/")) return "Product";
  if (pathname === "/products") return "Products";
  if (pathname === "/categories") return "Categories";
  if (pathname === "/stock") return "Stock";
  if (pathname === "/movements") return "Movements";
  return "StockPilot";
}

function Brand() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand">
        <Boxes size={20} />
      </span>
      <div>
        <p className="text-base font-semibold tracking-tight">StockPilot</p>
        <p className="text-xs text-slate-300">Inventory</p>
      </div>
    </div>
  );
}

function SideLinks({ onNavigate }) {
  return (
    <nav className="space-y-1 px-3 pb-4" aria-label="Main">
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy ${
                isActive ? "bg-brand text-white" : "text-slate-200 hover:bg-white/10"
              }`
            }
          >
            <Icon size={18} />
            {link.label}
          </NavLink>
        );
      })}
    </nav>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const name = typeof user?.name === "string" ? user.name : "";
  const title = titleFor(pathname);
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    function closeOnDesktop() {
      if (media.matches) setMenuOpen(false);
    }
    media.addEventListener("change", closeOnDesktop);
    return () => media.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const previouslyFocused = document.activeElement;
    const drawer = drawerRef.current;
    if (!drawer) return undefined;
    const focusable = () => [...drawer.querySelectorAll("a[href], button:not(:disabled)")];
    focusable()[0]?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
      else menuButtonRef.current?.focus();
    };
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-navy focus:ring-2 focus:ring-brand"
      >
        Skip to content
      </a>

      <aside className="hidden bg-navy text-white md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
        <Brand />
        <SideLinks />
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between bg-navy px-4 py-3 text-white md:hidden" aria-hidden={menuOpen || undefined}>
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand">
            <Boxes size={16} />
          </span>
          <p className="text-sm font-semibold">StockPilot</p>
        </div>
        <button
          ref={menuButtonRef}
          type="button"
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMenuOpen(true)}
        >
          <Menu size={18} />
          Menu
        </button>
      </div>

      {menuOpen ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" className="absolute inset-0 bg-navy/40" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
          <div ref={drawerRef} id="mobile-nav" className="relative flex h-full w-72 flex-col bg-navy text-white">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button
                type="button"
                className="rounded-lg p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <SideLinks onNavigate={() => setMenuOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="md:pl-64" aria-hidden={menuOpen || undefined}>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
          <h1 className="text-lg font-semibold text-navy">{title}</h1>
          <div className="flex items-center gap-3">
            <span className="max-w-[8rem] truncate text-sm font-medium text-slate-700 sm:max-w-xs">{name}</span>
            <Button
              variant="secondary"
              onClick={() => {
                void logout();
              }}
            >
              <LogOut size={16} />
              Logout
            </Button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 py-6 outline-none sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
