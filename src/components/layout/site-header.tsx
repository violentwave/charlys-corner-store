"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  addTransitionType,
  startTransition,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";

import { CartLink } from "@/components/layout/cart-link";
import { HEADER_COMPACT_EVENT, headerCompactHeld } from "@/components/layout/header-compact";
import { jumpToSection } from "@/components/layout/section-scroll";
import { useSession } from "@/components/layout/session";
import { SiteMenu } from "@/components/layout/site-menu";
import { CART_CHANGED_EVENT } from "@/lib/cart-events";
import { primaryNav, type NavItem } from "@/lib/nav";
import { site } from "@/lib/site";

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

/** Home sections that mean "no specific tab" (the Home tab stays highlighted). */
const HOME_SECTIONS = new Set(["design", "upload", "services", "how-it-works"]);

export function SiteHeader() {
  const pathname = usePathname();
  const { loading, user } = useSession();
  const [open, setOpen] = useState(false);
  // Scroll-spy (Home only): the id of the section currently in view, null for the top.
  const [activeSection, setActiveSection] = useState<string | null>(null);
  // Cart badge (members only): re-read once per page load and on every cart change.
  const [cartCount, setCartCount] = useState(0);
  const drawerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Collapse state for the status strip + phone page row.
  const [collapsed, setCollapsed] = useState(false);
  const [pageRowVisible, setPageRowVisible] = useState(true);
  // Held by the builder on phone step 3 (fixed canvas under the header): bar only, one height.
  const [compactHeld, setCompactHeld] = useState(false);
  useEffect(() => {
    const sync = () => setCompactHeld(headerCompactHeld());
    sync();
    window.addEventListener(HEADER_COMPACT_EVENT, sync);
    return () => window.removeEventListener(HEADER_COMPACT_EVENT, sync);
  }, []);
  const stripShown = !collapsed && !compactHeld;
  const pageRowShown = pageRowVisible && !compactHeld;
  const lastY = useRef(0);

  const isHome = pathname === "/";
  // On other pages no section is highlighted (the path-based rule applies instead).
  const effectiveSection = isHome ? activeSection : null;

  // Tag browser back/forward navigations so the directional slide plays the right way.
  useEffect(() => {
    const onPop = () => {
      startTransition(() => {
        try {
          addTransitionType("nav-back");
        } catch {
          /* unsupported browsers: no-op */
        }
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const signedIn = user !== null;
  // Keyed by the member: signing out and in as someone else re-reads their cart.
  const memberEmail = user?.email ?? null;
  useEffect(() => {
    if (!memberEmail) return;
    let alive = true;
    const read = () =>
      fetch("/api/cart", { cache: "no-store" })
        .then(async (res) => {
          if (!res.ok) return null;
          const data = (await res.json().catch(() => null)) as { items?: unknown[] } | null;
          return Array.isArray(data?.items) ? data.items.length : null;
        })
        .then((count) => {
          if (alive && count !== null) setCartCount(count);
        })
        .catch(() => undefined);
    void read();
    window.addEventListener(CART_CHANGED_EVENT, read);
    return () => {
      alive = false;
      window.removeEventListener(CART_CHANGED_EVENT, read);
    };
  }, [memberEmail]);

  const isActive = (item: NavItem) => {
    if (isHome && item.homeSection) return effectiveSection === item.homeSection;
    if (item.href === "/") return isHome ? effectiveSection === null : pathname === "/";
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  // Scroll-spy: a thin band around the viewport's middle decides the active tab.
  // `past-work` is not a tab, so it leaves the previous highlight in place.
  useEffect(() => {
    if (!isHome || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActiveSection(HOME_SECTIONS.has(visible.target.id) ? null : visible.target.id);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const id of ["design", "upload", "services", "how-it-works", "business", "about", "contact"]) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [isHome]);

  // Body scroll lock + focus management
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const drawer = drawerRef.current;
    const button = buttonRef.current;
    const focusables = drawer ? Array.from(drawer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : [];
    (focusables[0] ?? drawer)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !drawer) return;
      const nodes = Array.from(drawer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      button?.focus();
    };
  }, [open]);

  /**
   * Progressive enhancement (hybrid one-page Home): on `/`, tabs with a Home section
   * scroll to it instead of navigating; the href stays the real page URL for crawlers
   * and for normal navigation from any other page.
   */
  const onNavClick = (event: MouseEvent<HTMLAnchorElement>, item: NavItem) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!isHome) return;

    // Home while already on Home: back to the top (the builder), no reload.
    if (item.href === "/" && !item.homeSection) {
      event.preventDefault();
      history.replaceState(null, "", "/");
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      return;
    }

    if (item.homeSection) {
      const el = document.getElementById(item.homeSection);
      if (!el) return; // section missing — navigate normally
      event.preventDefault();
      history.replaceState(null, "", `#${item.homeSection}`);
      jumpToSection(item.homeSection);
    }
  };

  const renderNavLink = (item: NavItem, index: number) => {
    const active = isActive(item);
    return (
      <Link
        key={item.href}
        href={item.href}
        transitionTypes={["nav-forward"]}
        aria-current={active ? (isHome && item.homeSection ? "location" : "page") : undefined}
        onClick={(event) => onNavClick(event, item)}
        className={`relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[13px] tracking-wider whitespace-nowrap uppercase transition-colors duration-150 ${
          active ? "glass-chip text-neon-cyan" : "text-text-2 hover:text-text-1"
        }`}
      >
        <span aria-hidden="true" className="text-neon-pink">
          {String(index + 1).padStart(2, "0")}
        </span>
        {item.label}
        {active ? (
          <span aria-hidden="true" className="bg-neon-cyan shadow-glow-cyan absolute inset-x-2 -bottom-0.5 h-0.5" />
        ) : null}
      </Link>
    );
  };

  /** Members get a cyan status dot on the menu button; the label carries it too (not color alone). */
  const menuButtonLabel = open
    ? "Close menu"
    : user
      ? `Open menu, signed in as ${user.name ?? user.email}`
      : "Open menu";

  // Publish rendered header height as --header-h.
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const update = () => {
      document.documentElement.style.setProperty("--header-h", `${el.getBoundingClientRect().height}px`);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Collapse on scroll.
  useLayoutEffect(() => {
    const el = headerRef.current;
    const publishHeaderH = () => {
      if (el) document.documentElement.style.setProperty("--header-h", `${el.getBoundingClientRect().height}px`);
    };
    // Feedback-loop guard (P53-1 fix): the header is in the page flow, so collapsing or
    // expanding it moves the content. If that movement were read as the visitor scrolling,
    // the page row would flip back, resize the header again, and so on (it ping-ponged
    // 78px <-> 126px hundreds of times a second on phones). So: no scroll anchoring
    // (globals.css), and for HOLD ms after the header changes size we ignore scroll
    // direction and then re-baseline from where the page settled.
    const HOLD = 250;
    let raf = 0;
    let holdUntil = 0;
    let holdTimer = 0;
    let state = { collapsed: false, row: true };
    let holdFromY = 0;
    // When the hold ends, re-check where the page settled: a scroll that landed inside the
    // hold must still collapse/expand the header (direction is unknown, so position only).
    const settle = () => {
      const y = window.scrollY;
      const moved = y - holdFromY; // anchoring is off, so this is the visitor's own scroll
      lastY.current = y;
      if (y <= 24) apply({ collapsed: false, row: true });
      else if (moved < -8) apply({ collapsed: true, row: true });
      else if (moved > 8 || !state.collapsed) apply({ collapsed: true, row: false });
      publishHeaderH();
    };
    const apply = (next: { collapsed: boolean; row: boolean }) => {
      if (next.collapsed === state.collapsed && next.row === state.row) return;
      state = next;
      holdFromY = window.scrollY;
      holdUntil = performance.now() + HOLD;
      window.clearTimeout(holdTimer);
      holdTimer = window.setTimeout(settle, HOLD + 20);
      setCollapsed(next.collapsed);
      setPageRowVisible(next.row);
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        if (performance.now() < holdUntil) {
          lastY.current = y;
          publishHeaderH();
          return;
        }
        const delta = y - lastY.current;
        if (y <= 24) apply({ collapsed: false, row: true });
        else if (delta > 0) apply({ collapsed: true, row: false });
        else if (delta < -8) apply({ collapsed: true, row: true });
        else if (!state.collapsed) apply({ collapsed: true, row: false });
        lastY.current = y;
        publishHeaderH();
      });
    };
    lastY.current = window.scrollY;
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(holdTimer);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-50 px-[10px] pt-2 md:px-[12px] lg:px-[18px]"
        style={{ viewTransitionName: "site-header" }}
      >
        {/* Status strip */}
        <div
          data-testid="status-strip"
          className={`flex justify-center overflow-hidden transition-all duration-200 ease-[var(--ease-out-neon)] sm:justify-start ${
            stripShown ? "visible max-h-12 opacity-100" : "invisible max-h-0 opacity-0"
          }`}
        >
          <div className="glass-chip text-text-2 mb-2 inline-flex items-center gap-3 rounded-full px-3 py-1 font-mono text-[11px] tracking-[0.16em] uppercase">
            {/* desktop */}
            <span className="hidden items-center gap-3 sm:inline-flex">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="bg-neon-green h-1.5 w-1.5 rounded-full" />
                PORT ST. LUCIE · FL
              </span>
              <span>CUSTOM APPAREL &amp; SCREEN PRINTING</span>
              <Link href="/faq" className="text-neon-yellow underline-offset-4 hover:underline">
                15% OFF YOUR 2ND ORDER
              </Link>
            </span>
            {/* phone */}
            <span className="inline-flex items-center gap-2 sm:hidden">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="bg-neon-green h-1.5 w-1.5 rounded-full" />
                PORT ST. LUCIE · FL
              </span>
              <span className="text-neon-yellow">15% OFF 2ND ORDER</span>
            </span>
          </div>
        </div>

        {/* Bar */}
        <div className="glass rounded-2xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 lg:h-[68px] lg:flex-nowrap lg:gap-2 lg:py-0">
            {/* logo block */}
            <Link href="/" className="order-1 flex shrink-0 items-center gap-2" aria-label={`${site.name} home`}>
              <Image
                src="/brand/logo.png"
                alt={site.name}
                width={72}
                height={48}
                priority
                className="h-10 w-auto lg:h-11"
              />
            </Link>
            <span
              aria-hidden="true"
              className="font-heading text-text-1 hidden text-sm tracking-[0.14em] uppercase sm:inline"
            >
              CHARLY&apos;S<span className="text-neon-pink">{"//"}</span>CS
            </span>

            {/* divider desktop */}
            <span aria-hidden="true" className="order-1 hidden h-8 w-px bg-[var(--glass-border)] lg:block" />

            {/* desktop primary nav */}
            <nav
              aria-label="Primary"
              className="order-3 hidden basis-full items-center justify-center gap-1 lg:order-2 lg:flex lg:flex-1 lg:basis-auto"
            >
              {primaryNav.map((item, i) => renderNavLink(item, i))}
            </nav>

            {/* right controls */}
            <div className="order-2 ml-auto flex items-center gap-2 lg:order-3 lg:ml-0">
              {signedIn && !loading ? <CartLink count={cartCount} /> : null}
              {/* Design Your Own CTA */}
              <Link
                href="/#design"
                transitionTypes={["nav-forward"]}
                className="bg-neon-pink text-bg-0 focus-visible:ring-neon-cyan clip-corners hidden items-center px-4 py-2 text-sm font-semibold transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:outline-none lg:inline-flex"
              >
                Design Your Own
                <span aria-hidden="true" className="ml-1">
                  →
                </span>
              </Link>
              <Link
                href="/#design"
                transitionTypes={["nav-forward"]}
                aria-label="Design Your Own"
                data-testid="design-cta-compact"
                className="bg-neon-pink text-bg-0 focus-visible:ring-neon-cyan clip-corners-sm inline-flex h-11 items-center px-3 text-xs font-semibold transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:outline-none lg:hidden"
              >
                Design
                <span aria-hidden="true" className="ml-1">
                  →
                </span>
              </Link>

              <button
                ref={buttonRef}
                type="button"
                data-testid="menu-button"
                className="glass-chip focus-visible:ring-neon-cyan relative inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors focus-visible:ring-2 focus-visible:outline-none"
                aria-expanded={open}
                aria-controls="site-menu"
                aria-label={menuButtonLabel}
                onClick={() => setOpen((value) => !value)}
              >
                {user && !loading ? (
                  <span
                    aria-hidden="true"
                    data-testid="menu-member-dot"
                    className="bg-neon-cyan shadow-glow-cyan absolute top-1.5 right-1.5 h-2 w-2 rounded-full"
                  />
                ) : null}
                <span aria-hidden="true" className="flex flex-col gap-1.5">
                  <span
                    className={`block h-0.5 w-5 bg-current transition-transform duration-150 ${
                      open ? "translate-y-2 rotate-45" : ""
                    }`}
                  />
                  <span
                    className={`block h-0.5 w-3 bg-current transition-opacity duration-150 ${
                      open ? "opacity-0" : "opacity-100"
                    }`}
                  />
                  <span
                    className={`block h-0.5 w-5 bg-current transition-transform duration-150 ${
                      open ? "-translate-y-2 -rotate-45" : ""
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* phone page row */}
            <div
              className={`order-3 basis-full overflow-hidden transition-all duration-200 ease-[var(--ease-out-neon)] lg:hidden ${
                pageRowShown ? "visible max-h-12 opacity-100" : "invisible max-h-0 opacity-0"
              }`}
            >
              <div className="-mx-3 border-t border-[var(--glass-border)] px-3 pt-2">
                <nav
                  aria-label="Primary"
                  className={`flex [scroll-snap-type:x_mandatory] [scrollbar-width:none] items-center gap-1 overflow-x-auto pb-1 [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
                    pageRowShown ? "visible" : "invisible"
                  }`}
                >
                  {primaryNav.map((item, i) => (
                    <span key={item.href} className="shrink-0 [scroll-snap-align:start]">
                      {renderNavLink(item, i)}
                    </span>
                  ))}
                </nav>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Site menu drawer */}
      <div
        className={`fixed inset-0 z-[60] overflow-hidden ${open ? "pointer-events-auto" : "pointer-events-none"}`}
        aria-hidden={!open}
        inert={!open}
      >
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          aria-label="Close menu"
          className={`bg-bg-0/70 absolute inset-0 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none ${
            open ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setOpen(false)}
        />
        <div
          id="site-menu"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          tabIndex={-1}
          data-open={open || undefined}
          style={{ viewTransitionName: "site-menu" }}
          className={`glass absolute inset-y-0 right-0 flex w-[88vw] max-w-sm flex-col overflow-y-auto transition-transform duration-200 motion-reduce:transition-none ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[var(--glass-border)] px-5 py-4">
            <span className="text-neon-cyan font-mono text-sm tracking-widest uppercase">[ MENU ]</span>
            <button
              type="button"
              className="glass-chip focus-visible:ring-neon-cyan inline-flex h-11 w-11 items-center justify-center rounded-xl focus-visible:ring-2 focus-visible:outline-none"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <span aria-hidden="true" className="text-xl leading-none">
                ×
              </span>
            </button>
          </div>
          <SiteMenu close={() => setOpen(false)} isActive={isActive} cartCount={cartCount} />
        </div>
      </div>
    </>
  );
}
