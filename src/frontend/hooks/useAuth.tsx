import { createContext, useContext, useState, ReactNode } from "react";

interface DemoUser {
    id: string;
    email: string;
    user_metadata: { display_name: string };
}
interface AuthContextType {
  user: DemoUser | null;
  session: null;
  loading: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  signUp: (email: string, password: string, displayName?: string) => Promise<any>;
  signIn: (email: string, password: string) => Promise<any>;
  signOut: () => Promise<any>;
  enterDemoMode: () => void;
}

const demoUser: DemoUser = {
    id: "demo-user-001",
    email: "demo@timevault.app",
    user_metadata: { display_name: "Demo User" },
};
const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [isDemoMode, setIsDemoMode] = useState(
        () => sessionStorage.getItem("demo_mode") === "true"
    );
    const user = isDemoMode ? demoUser : null;

    const signUp = async (_email: string, _password: string, _displayName?: string) => {
      return { data: null, error: { message: "Sign-up is disabled in demo mode." } };
    };
    const signIn = async (_email: string, _password: string) => {
      enterDemoMode();
      return { data: { user: demoUser }, error: null };
    };

    const signOut = async () => {
       sessionStorage.removeItem("demo_mode");
       setIsDemoMode(false);
       return { error: null };
    };

    const enterDemoMode = () => {
        sessionStorage.setItem("demo_mode", "true");
        setIsDemoMode(true);
    };

    const isAuthenticated = isDemoMode;

    return (
        <AuthContext.Provider
          value={{
            user, session: null,
            loading: false, isAuthenticated, isDemoMode,
            signUp, signIn, signOut, enterDemoMode,
          }}
        >
          {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
