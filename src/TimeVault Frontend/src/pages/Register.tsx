import { useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/timevault-logo.png";
import { WireButton, WireInput } from "@/components/wireframe";
import { useToast } from "@/hooks/use-toast";
import { PageLayout } from "@/components/PageLayout";

const Register = () => {
   const navigate = useNavigate();
   const { toast } = useToast();

   const [displayName, setDisplayName] = useState("");
   const [email, setEmail] = useState("");
   const [password, setPassword] = useState("");

   const register = () => {
      toast({ title: "Account created!", description: "Welcome (demo mode)" });
      navigate("/user-dashboard");
   };

   return (
    <PageLayout code="P-16" centered showBackToMenu={false} showHeader={false} showFooter={false}>
      <div className="panel w-full max-w-sm text-center py-10 px-8 shadow-lg">
          <img src={logo} alt="TimeVault Logo" className="w-10 h-10 mx-auto mb-4 object-contain" />
          <h1 className="text-lg font-serif font-bold tracking-wide mb-2">Create Account</h1>
          <p className="text-xs text-muted-foreground font-body mb-8">Register to save queries and generate reports.</p>
          <div className="flex flex-col gap-4 mb-6">
            <WireInput label="Display Name" placeholder="Enter your name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            <WireInput label="Email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <WireInput label="Password" placeholder="Create a password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <WireButton filled accent className="w-full py-3 mb-4" onClick={register}>Create Account</WireButton>
          <p className="text-xs text-muted-foreground font-body mb-6">
              Already have an account?{" "}
              <span className="text-olive hover:text-olive-light cursor-pointer font-medium transition-colors" onClick={() => navigate("/user-login")}>Sign in</span>
          </p>
          <WireButton onClick={() => navigate("/")}>Back to Sign In</WireButton>
      </div>
    </PageLayout>
   );
};

export default Register;
