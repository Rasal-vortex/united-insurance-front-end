import {
  Activity,
  BadgeCheck,
  Building2,
  CalendarClock,
  ChevronRight,
  FileText,
  FolderOpen,
  GitBranch,
  LayoutDashboard,
  ShieldCheck,
  Users,
  UserRoundSearch,
  Wallet,
  X,
} from "@/components/ui/material-icons";
import Image from "next/image";

const navigationGroups = [
  {
    title: "Workspace",
    links: [
      { label: "Customers", href: "/branch/customers", icon: Users },
      { label: "Policies", href: "/branch/policies", icon: ShieldCheck },
      { label: "Insurers", href: "/admin/insurers", icon: Building2 },
      { label: "Renewals", href: "/branch/renewals", icon: CalendarClock },
      // { label: "Branch finance", href: "/branch/finance", icon: Wallet, branchOnly: true },
    ],
  },
  {
    title: "Administration",
    links: [
      {
        label: "Branches",
        href: "/admin/branches",
        icon: GitBranch,
        adminOnly: true,
      },
      {
        label: "Biju Works",
        href: "/admin/biju-works",
        icon: FolderOpen,
        adminOnly: true,
      },
      { label: "Staff", href: "/branch/staff", icon: BadgeCheck, hidden: true },
    ],
  },
  {
    title: "Insights",
    links: [
      { label: "Overview", href: "/overview", icon: LayoutDashboard },
      { label: "Reports", href: "/admin/reports", icon: FileText },
    ],
  },
];

export const AppSidebar = ({
  currentPath,
  onNavigate,
  user,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const isAdmin = user?.userType === "ADMIN";
  const aliases = {
    "/branch/dashboard": ["/", "/dashboard", "/admin/dashboard"],
    "/admin/branches": ["/branches"],
    "/admin/insurers": ["/insurers"],
    "/branch/staff": ["/staff", "/staff-management"],
    "/branch/customers": ["/customers"],
    "/branch/policies": ["/policies"],
    "/branch/finance": ["/finance"],
    "/branch/renewals": ["/renewals"],
    "/branch/activities": ["/activities"],
    "/overview": ["/admin/overview"],
    "/admin/reports": ["/reports"],
  };
  const isActive = (path) =>
    currentPath === path ||
    currentPath.startsWith(`${path}/`) ||
    (aliases[path] || []).includes(currentPath);

  const handleLinkClick = (path, event) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      onCloseMobile?.();
      return;
    }
    event.preventDefault();
    onNavigate(path);
    onCloseMobile?.();
  };

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-[#183d50]/40 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-56 flex-col border-r border-[#d6e3ea] bg-[#f1f6fa] transition-transform duration-200 motion-reduce:transition-none lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-24 items-center justify-between border-b border-[#d6e3ea] bg-[#e1e9f4] px-3">
          <button
            type="button"
            onClick={() => {
              onNavigate("/overview");
              onCloseMobile?.();
            }}
            aria-label="United Insurance home"
            className="flex h-full min-w-0 flex-1 items-center justify-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#075778]"
          >
            <span className="relative block h-[94px] w-[200px] shrink-0 overflow-hidden">
              <Image
                src="/united-insurance-logo.png"
                alt="United Insurance Agency"
                width={163}
                height={163}
                priority
                className="absolute left-1/2 top-1/2 h-[163px] w-[163px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
              />
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-md p-1.5 text-[#5c7481] hover:bg-[#eaf3f7] lg:hidden"
            aria-label="Close navigation"
          >
            <X size={17} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {navigationGroups.map((group) => {
            const links = group.links.filter(
              (link) =>
                !link.hidden &&
                (!link.adminOnly || isAdmin) && (!link.branchOnly || !isAdmin),
            );
            if (!links.length) return null;
            return (
              <nav key={group.title} aria-label={group.title}>
                <h2 className="mb-1.5 px-2 text-[10px] font-semibold tracking-[0.08em] text-[#8096a1]">
                  {group.title}
                </h2>
                <div className="space-y-0.5">
                  {links.map(({ label, href, icon: Icon, adminOnly }) => (
                    <a
                      key={href}
                      href={href}
                      onClick={(event) => handleLinkClick(href, event)}
                      aria-current={isActive(href) ? "page" : undefined}
                      className={`group relative flex min-h-10 items-center gap-2.5 rounded-md px-3 text-[12px] transition-[background-color,color,transform] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#075778] ${isActive(href) ? "bg-[#e4f1f7] font-semibold text-[#064968]" : "text-[#526b78] hover:bg-[#eaf3f7] hover:text-[#183d50]"}`}
                    >
                      {isActive(href) && (
                        <span
                          key={currentPath}
                          aria-hidden="true"
                          className="nav-active-indicator absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-[#f3b53c]"
                        />
                      )}
                      <Icon
                        size={16}
                        strokeWidth={1.8}
                        className={`transition-transform duration-200 ${isActive(href) ? "scale-105 text-[#075778]" : "text-[#77909d] group-hover:text-[#064968]"}`}
                      />
                      <span className="flex-1">{label}</span>
                      {adminOnly && (
                        <span className="rounded bg-[#dce8ee] px-1.5 py-0.5 text-[9px] font-semibold text-[#526b78]">
                          Admin
                        </span>
                      )}
                      {isActive(href) && (
                        <ChevronRight
                          size={13}
                          className="text-[#075778] transition-transform duration-200"
                        />
                      )}
                    </a>
                  ))}
                </div>
              </nav>
            );
          })}
        </div>

        <div className="flex items-center gap-2 border-t border-[#d6e3ea] px-5 py-3 text-[10px] text-[#6e8591]">
          <Building2 size={14} strokeWidth={1.8} />
          <span>Insurance operations</span>
        </div>
      </aside>
    </>
  );
};
