import Image from "next/image";
import Link from "next/link";

import { CookieSettingsButton } from "@/components/analytics/cookie-settings-button";
import { BackToTop } from "@/components/layout/back-to-top";
import { CurrentYear } from "@/components/layout/current-year";
import { TrackOrderLink } from "@/components/layout/track-order-link";

import { createNav, helpNav } from "@/lib/nav";
import { PRINT_METHODS } from "@/lib/print-methods";
import { site } from "@/lib/site";

const methodLine = PRINT_METHODS.slice(0, 4)
  .map((m) => m.name.split(" ")[0]?.toLowerCase())
  .filter(Boolean)
  .join(", ");

export function SiteFooter() {
  const socialEntries = Object.entries(site.socials) as [string, string][];

  return (
    <footer className="mt-8 px-[10px] pb-4 md:px-[12px] lg:px-[18px]" style={{ viewTransitionName: "site-footer" }}>
      <div className="glass relative rounded-2xl">
        {/* cyan corner brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t-2 border-l-2 border-[var(--neon-cyan)] opacity-70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 h-3 w-3 border-t-2 border-r-2 border-[var(--neon-cyan)] opacity-70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b-2 border-l-2 border-[var(--neon-cyan)] opacity-70"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r-2 border-b-2 border-[var(--neon-cyan)] opacity-70"
        />

        <div className="hidden grid-cols-4 gap-0 px-6 py-[26px] lg:grid">
          {/* col 1 */}
          <div className="flex flex-col gap-2 pr-4">
            <Image src="/brand/logo.png" alt={`${site.name} logo`} width={72} height={48} className="h-13 w-auto" />
            <p className="text-text-2 text-sm">Custom tees, hats, hoodies &amp; promo products, {site.city}, FL.</p>
            <p aria-hidden="true" className="text-neon-yellow font-mono text-sm">
              &gt; have_a_ruffin_awesome_day
              <span className="animate-blink-cursor text-neon-cyan">_</span>
            </p>
            {socialEntries.length > 0 ? (
              <ul className="mt-1 flex gap-3">
                {socialEntries.map(([network, url]) => (
                  <li key={network}>
                    <a
                      href={url}
                      className="text-text-2 hover:text-neon-cyan text-sm transition-colors"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {network}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {/* col 2 */}
          <nav aria-label="Create" className="flex flex-col gap-2 border-l border-[var(--glass-border)] pl-4">
            <p className="text-neon-cyan font-mono text-xs tracking-widest uppercase">[ CREATE ]</p>
            <ul className="flex flex-col gap-1">
              {createNav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    transitionTypes={["nav-forward"]}
                    className="text-text-2 hover:text-neon-cyan block text-[14px] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* col 3 */}
          <nav aria-label="Help" className="flex flex-col gap-2 border-l border-[var(--glass-border)] pl-4">
            <p className="text-neon-cyan font-mono text-xs tracking-widest uppercase">[ HELP ]</p>
            <ul className="flex flex-col gap-1">
              {helpNav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    transitionTypes={["nav-forward"]}
                    className="text-text-2 hover:text-neon-cyan block text-[14px] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <TrackOrderLink />
              </li>
            </ul>
          </nav>

          {/* col 4 */}
          <div className="flex flex-col gap-2 border-l border-[var(--glass-border)] pl-4">
            <p className="text-neon-cyan font-mono text-xs tracking-widest uppercase">[ CONTACT ]</p>
            <a
              href={`mailto:${site.email}`}
              className="text-text-1 decoration-neon-pink hover:text-neon-pink text-sm underline underline-offset-4"
            >
              {site.email.toLowerCase()}
            </a>
            <p className="text-text-2 text-sm">
              {methodLine.charAt(0).toUpperCase() + methodLine.slice(1)} and more, all in house.
            </p>
          </div>
        </div>

        {/* phone compact */}
        <div className="flex flex-col gap-2 px-4 py-3 lg:hidden">
          <div className="flex items-center gap-3">
            <Image src="/brand/logo.png" alt={`${site.name} logo`} width={72} height={48} className="h-10 w-auto" />
            <p aria-hidden="true" className="text-neon-yellow font-mono text-xs">
              &gt; have_a_ruffin_awesome_day
              <span className="animate-blink-cursor text-neon-cyan">_</span>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <nav aria-label="Create" className="flex flex-col">
              <p className="text-neon-cyan font-mono text-xs tracking-widest uppercase">[ CREATE ]</p>
              <ul className="flex flex-col">
                {createNav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      transitionTypes={["nav-forward"]}
                      className="text-text-2 hover:text-neon-cyan block py-1 text-[13px] transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-label="Help" className="flex flex-col">
              <p className="text-neon-cyan font-mono text-xs tracking-widest uppercase">[ HELP ]</p>
              <ul className="flex flex-col">
                {helpNav.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      transitionTypes={["nav-forward"]}
                      className="text-text-2 hover:text-neon-cyan block py-1 text-[13px] transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <TrackOrderLink />
                </li>
              </ul>
            </nav>
          </div>
          <div className="flex items-center justify-between gap-3">
            <a
              href={`mailto:${site.email}`}
              className="text-text-1 decoration-neon-pink hover:text-neon-pink text-sm underline underline-offset-4"
            >
              {site.email.toLowerCase()}
            </a>
            <BackToTop />
          </div>
        </div>

        <p className="sr-only">{site.tagline}</p>
        {/* bottom bar */}
        <div className="border-t border-[var(--glass-border)]">
          <div className="text-text-3 mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-3 font-mono text-[11px] sm:flex-row sm:px-6">
            <p>
              © <CurrentYear /> {site.legalName}
            </p>
            <CookieSettingsButton />
            <span
              aria-hidden="true"
              className="from-neon-pink/60 hidden h-px flex-1 bg-gradient-to-r to-transparent sm:block"
            />
            <span className="hidden sm:inline-flex">
              <BackToTop />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
