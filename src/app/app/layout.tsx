import { Nav } from "@/components/Nav";
import { StoreProvider } from "@/lib/store";
import { StorageBadge } from "@/components/StorageBadge";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <a href="#main" className="sr-only z-50 rounded-full bg-ink px-4 py-2 text-paper focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <div className="md:flex">
        <Nav />
        <StorageBadge />
        <main id="main" tabIndex={-1} className="min-h-dvh min-w-0 flex-1 px-5 pb-28 pt-8 sm:px-8 md:pb-12 md:pt-12">{children}</main>
      </div>
    </StoreProvider>
  );
}
