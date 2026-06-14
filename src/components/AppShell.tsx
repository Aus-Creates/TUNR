import { BarChart3, BookOpenText, Building2, CarFront, Database, FileText, Gauge, Home, LogIn, PackageSearch, ShieldCheck, UserCircle, Wrench } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/session";

const nav = [
  { href: "/", label: "Home", icon: Home },
  { href: "/builder", label: "Builder", icon: Wrench },
  { href: "/parts", label: "Parts", icon: PackageSearch },
  { href: "/manuals", label: "Manuals", icon: BookOpenText },
  { href: "/builds", label: "Builds", icon: CarFront },
  { href: "/report", label: "Report", icon: FileText },
  { href: "/data-sources", label: "Data", icon: Database },
  { href: "/manufacturer", label: "Manufacturers", icon: Building2 },
  { href: "/shops", label: "Shops", icon: BarChart3 },
  { href: "/vision", label: "Vision", icon: ShieldCheck },
];

export async function NavBar() {
  const user = await getCurrentUser();
  const fullNav = user?.role === "ADMIN" ? [...nav, { href: "/admin/review", label: "Review", icon: ShieldCheck }] : nav;
  return (
    <header className="sticky top-0 z-40 border-b border-[#263241] bg-[#0B0F14]/92 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1500px] items-center gap-4 px-4 py-3 md:px-6">
        <Link href="/" className="flex min-w-fit items-center gap-3 rounded-md">
          <span className="flex h-9 w-9 items-center justify-center rounded-md border border-[#2F8CFF]/40 bg-[#10233a]">
            <Gauge className="h-5 w-5 text-[#35D3FF]" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-sm font-semibold uppercase tracking-[0.12em] text-[#F4F7FA]">Graphite Garage</span>
            <span className="block text-xs text-[#66717F]">Build before you buy</span>
          </span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 overflow-x-auto lg:flex" aria-label="Primary navigation">
          {fullNav.map((item) => (
            <Link key={item.href} href={item.href} className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[#9BA8B5] hover:bg-[#16202B] hover:text-[#F4F7FA]">
              <item.icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </Link>
          ))}
          {user ? (
            <a href="/api/account/signout/redirect" className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[#9BA8B5] hover:bg-[#16202B] hover:text-[#F4F7FA]">
              <UserCircle className="h-4 w-4" />
              {user.email}
            </a>
          ) : (
            <Link href="/login" className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[#F4F7FA] hover:bg-[#16202B]">
              <LogIn className="h-4 w-4" />
              Sign in
            </Link>
          )}
        </nav>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-[#17202b] px-4 py-2 lg:hidden" aria-label="Mobile navigation">
        {fullNav.map((item) => (
          <Link key={item.href} href={item.href} className="inline-flex min-w-fit items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[#9BA8B5] hover:bg-[#16202B]">
            <item.icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </Link>
        ))}
        <Link href={user ? "/api/account/signout/redirect" : "/login"} className="inline-flex min-w-fit items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[#9BA8B5] hover:bg-[#16202B]">
          {user ? <UserCircle className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
          {user ? "Sign out" : "Sign in"}
        </Link>
      </nav>
    </header>
  );
}

export async function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0B0F14] text-[#F4F7FA]">
      <div className="pointer-events-none fixed inset-0 -z-0 bg-[linear-gradient(rgba(47,140,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(47,140,255,0.06)_1px,transparent_1px)] bg-[size:42px_42px] opacity-20" />
      <NavBar />
      <main className="relative z-10 mx-auto w-full max-w-[1500px] px-4 py-6 md:px-6 md:py-8">{children}</main>
    </div>
  );
}
