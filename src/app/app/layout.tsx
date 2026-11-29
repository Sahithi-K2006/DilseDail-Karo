import { Nav } from "@/components/Nav";
import { StoreProvider } from "@/lib/store";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <div className="md:flex">
        <Nav />
        <main className="min-h-dvh min-w-0 flex-1 px-5 pb-28 pt-8 sm:px-8 md:pb-12 md:pt-12">{children}</main>
      </div>
    </StoreProvider>
  );
}
