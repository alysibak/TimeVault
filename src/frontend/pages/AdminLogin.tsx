import { useNavigate } from "react-router-dom";
import logo from "@/assets/timevault-logo.png";
import { PageLayout } from "@/components/PageLayout";
import { WireButton, WireInput } from "@/components/wireframe";

export default function AdminLogin() {
    const navigate = useNavigate();
    return (
      <PageLayout code="P-18" centered showBackToMenu={false} showHeader={false} showFooter={false}>
          <div className="panel w-full max-w-sm text-center py-10 px-8 shadow-lg">
            <img src={logo} alt="TimeVault Logo" className="w-10 h-10 mx-auto mb-4 object-contain" />
            <h1 className="text-lg font-serif font-bold tracking-wide mb-2">Admin Login</h1>
            <p className="text-xs text-muted-foreground font-body mb-8">Restricted access for system administrators.</p>

            <div className="flex flex-col gap-4 mb-6">
                <WireInput label="Username" placeholder="Enter username" />
                <WireInput label="Password" placeholder="Enter password" type="password" />
            </div>
            <WireButton filled accent className="w-full py-3 mb-6" onClick={() => navigate("/admin-dashboard")}>Sign In</WireButton>
            <WireButton onClick={() => navigate("/")}>Back to Sign In</WireButton>
          </div>
      </PageLayout>
    );
}
