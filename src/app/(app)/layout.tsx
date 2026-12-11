import BottomNav from "@/components/BottomNav";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-[520px] bg-paper pb-[calc(96px+env(safe-area-inset-bottom))] shadow-[0_0_80px_rgba(35,32,27,0.06)] md:max-w-[760px]">
      {children}
      <BottomNav />
    </div>
  );
}
