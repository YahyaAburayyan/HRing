import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const path = location.pathname;

  const linkBase =
    "h-full flex items-center font-sans text-sm font-medium tracking-tight hover:bg-slate-50 transition-colors cursor-pointer pt-[18px] pb-4";
  const linkActive = "text-indigo-600 border-b-2 border-indigo-600";
  const linkInactive = "text-slate-500 hover:text-slate-900";

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <nav className="bg-white border-b border-slate-200 shadow-sm w-full sticky top-0 z-50">
      <div className="flex items-center justify-between px-6 py-0 h-16 w-full max-w-[1440px] mx-auto">
        <div className="flex items-center gap-lg h-full">
          <Link
            to="/dashboard"
            className="text-xl font-bold tracking-tighter text-slate-900 flex items-center"
          >
            <span
              className="material-symbols-outlined mr-2 text-secondary"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              work
            </span>
            HRing
          </Link>

          <div className="hidden md:flex relative ml-md group">
            <span className="material-symbols-outlined absolute left-2 top-1/2 -translate-y-1/2 text-outline-variant group-focus-within:text-secondary transition-colors text-[20px]">
              search
            </span>
            <input
              className="pl-9 pr-3 py-2 rounded border border-[#E2E8F0] bg-surface-container-lowest text-body-sm text-on-surface focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all w-64 shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)]"
              placeholder="Search..."
              type="text"
            />
          </div>

          <div className="hidden md:flex items-center gap-md h-full ml-lg">
            <Link
              to="/dashboard"
              className={`${linkBase} ${path.startsWith("/dashboard") ? linkActive : linkInactive}`}
            >
              Dashboard
            </Link>
            <Link
              to="/jobs"
              className={`${linkBase} ${path.startsWith("/jobs") ? linkActive : linkInactive}`}
            >
              Jobs
            </Link>
            <a className={`${linkBase} ${linkInactive}`} href="#">
              Candidates
            </a>
            <a className={`${linkBase} ${linkInactive}`} href="#">
              Interviews
            </a>
          </div>
        </div>

        <div className="flex items-center gap-md h-full">
          <button className="text-slate-500 hover:text-slate-900 hover:bg-slate-50 p-2 rounded transition-colors flex items-center justify-center">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="hidden md:flex font-sans text-sm font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-50 transition-colors px-md py-2 rounded border border-[#E2E8F0]">
            Settings
          </button>
          {user && (
            <span className="hidden md:block font-sans text-sm text-slate-600 font-medium">
              {user.firstName}
            </span>
          )}
          <div className="h-8 w-8 rounded-full bg-surface-container-high overflow-hidden ml-2 border border-[#E2E8F0] flex items-center justify-center">
            <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
              person
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="hidden md:flex text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors px-md py-2 rounded border border-[#E2E8F0] font-sans text-sm font-medium items-center gap-xs"
          >
            <span className="material-symbols-outlined text-[16px]">logout</span>
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
