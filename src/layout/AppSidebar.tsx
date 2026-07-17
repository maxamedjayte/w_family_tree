"use client";
import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import { useCurrentUser } from "../context/UserContext";
import {
  BoxCubeIcon,
  BoxIcon,
  ChevronDownIcon,
  GridIcon,
  GroupIcon,
  HorizontaLDots,
  PieChartIcon,
  UserCircleIcon,
} from "../icons/index";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string }[];
};

type Group = { key: string; title: string; items: NavItem[] };

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const { isAdmin } = useCurrentUser();
  const pathname = usePathname();

  const groups: Group[] = useMemo(() => {
    const g: Group[] = [
      {
        key: "main",
        title: "Menu",
        items: [
          { icon: <GridIcon />, name: "Dashboard", path: "/" },
          { icon: <BoxCubeIcon />, name: "Family Tree", path: "/tree" },
          {
            icon: <GroupIcon />,
            name: "Person Profile",
            subItems: [
              { name: "Create Person", path: "/persons/new" },
              { name: "List Persons", path: "/persons" },
            ],
          },
        ],
      },
      {
        key: "reports",
        title: "Reports",
        items: [{ icon: <PieChartIcon />, name: "Reports", path: "/reports" }],
      },
    ];
    if (isAdmin) {
      g.push({
        key: "mgmt",
        title: "Management",
        items: [
          {
            icon: <BoxIcon />,
            name: "Location",
            subItems: [
              { name: "Country", path: "/locations/countries" },
              { name: "Region", path: "/locations/regions" },
              { name: "City", path: "/locations/cities" },
            ],
          },
          { icon: <UserCircleIcon />, name: "Users", path: "/users" },
        ],
      });
    }
    return g;
  }, [isAdmin]);

  const isActive = useCallback(
    (path: string) => {
      if (path === "/") return pathname === "/";
      if (path === "/persons") {
        return pathname === "/persons" || /^\/persons\/(?!new)/.test(pathname);
      }
      return pathname === path || pathname.startsWith(path + "/");
    },
    [pathname]
  );

  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Auto-open the submenu whose child is the current page.
  useEffect(() => {
    let matched: string | null = null;
    groups.forEach((grp) => {
      grp.items.forEach((nav, i) => {
        nav.subItems?.forEach((s) => {
          if (isActive(s.path)) matched = `${grp.key}-${i}`;
        });
      });
    });
    setOpenSubmenu(matched);
  }, [pathname, groups, isActive]);

  useEffect(() => {
    if (openSubmenu && subMenuRefs.current[openSubmenu]) {
      setSubMenuHeight((prev) => ({
        ...prev,
        [openSubmenu]: subMenuRefs.current[openSubmenu]?.scrollHeight || 0,
      }));
    }
  }, [openSubmenu]);

  const handleToggle = (key: string) =>
    setOpenSubmenu((prev) => (prev === key ? null : key));

  const renderItems = (items: NavItem[], prefix: string) => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => {
        const key = `${prefix}-${index}`;
        const opened = openSubmenu === key;
        return (
          <li key={nav.name}>
            {nav.subItems ? (
              <button
                onClick={() => handleToggle(key)}
                className={`menu-item group ${
                  opened ? "menu-item-active" : "menu-item-inactive"
                } cursor-pointer ${
                  !isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"
                }`}
              >
                <span
                  className={opened ? "menu-item-icon-active" : "menu-item-icon-inactive"}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className="menu-item-text">{nav.name}</span>
                )}
                {(isExpanded || isHovered || isMobileOpen) && (
                  <ChevronDownIcon
                    className={`ml-auto h-5 w-5 transition-transform duration-200 ${
                      opened ? "rotate-180 text-brand-500" : ""
                    }`}
                  />
                )}
              </button>
            ) : (
              nav.path && (
                <Link
                  href={nav.path}
                  className={`menu-item group ${
                    isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                  }`}
                >
                  <span
                    className={
                      isActive(nav.path)
                        ? "menu-item-icon-active"
                        : "menu-item-icon-inactive"
                    }
                  >
                    {nav.icon}
                  </span>
                  {(isExpanded || isHovered || isMobileOpen) && (
                    <span className="menu-item-text">{nav.name}</span>
                  )}
                </Link>
              )
            )}
            {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
              <div
                ref={(el) => {
                  subMenuRefs.current[key] = el;
                }}
                className="overflow-hidden transition-all duration-300"
                style={{ height: opened ? `${subMenuHeight[key] || 0}px` : "0px" }}
              >
                <ul className="ml-9 mt-2 space-y-1">
                  {nav.subItems.map((s) => (
                    <li key={s.name}>
                      <Link
                        href={s.path}
                        className={`menu-dropdown-item ${
                          isActive(s.path)
                            ? "menu-dropdown-item-active"
                            : "menu-dropdown-item-inactive"
                        }`}
                      >
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  const sectionTitle = (label: string) => (
    <h2
      className={`mb-4 flex text-xs uppercase leading-[20px] text-gray-400 ${
        !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
      }`}
    >
      {isExpanded || isHovered || isMobileOpen ? label : <HorizontaLDots />}
    </h2>
  );

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200
        ${
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`flex py-8 ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-lg font-bold text-white">
            <Image src="/images/logo/logo-icon.svg" alt="Logo" width={20} height={20} />
          </span>
          {(isExpanded || isHovered || isMobileOpen) && (
            <span className="text-lg font-semibold text-gray-800 dark:text-white/90">
              Family Tree
            </span>
          )}
        </Link>
      </div>

      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-6">
            {groups.map((grp) => (
              <div key={grp.key}>
                {sectionTitle(grp.title)}
                {renderItems(grp.items, grp.key)}
              </div>
            ))}
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
