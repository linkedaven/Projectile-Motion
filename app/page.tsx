import { MethodBand } from "@/components/method-band";
import { Simulator } from "@/components/simulator";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function Page() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <Simulator />
      <MethodBand />
      <SiteFooter />
    </div>
  );
}
