import { RouteRail } from "@/components/ui/RouteRail";

export default function PlanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <RouteRail />
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
