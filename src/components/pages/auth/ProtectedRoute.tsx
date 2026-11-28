import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type PropsWithChildren } from "react";

import { useAuth } from "@/components/pages/auth/auth-context";
import { hasAdminAccess } from "@/components/pages/auth/adminAccess";
import { supabase } from "@/lib/supabase";

export default function ProtectedRoute({ children }: PropsWithChildren) {
  const { session, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const admin = hasAdminAccess(session?.user);
  const userId = admin ? session?.user.id : undefined;
  const [validatedUser, setValidatedUser] = useState<string>();
  const [validationFailed, setValidationFailed] = useState(false);

  useEffect(() => {
    if (!loading && !admin) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, admin, pathname, router]);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();

    async function validate() {
      const { data, error } = await supabase.rpc("is_kidscon_admin").abortSignal(controller.signal);
      if (controller.signal.aborted) return;

      setValidationFailed(Boolean(error));
      if (error) return;
      if (data) {
        setValidatedUser(userId);
      } else {
        setValidatedUser(undefined);
        await supabase.auth.signOut({ scope: "local" });
        if (!controller.signal.aborted) {
          router.replace(`/login?next=${encodeURIComponent(pathname)}`);
        }
      }
    }

    void validate();
    const timer = window.setInterval(() => void validate(), 30_000);
    window.addEventListener("focus", validate);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", validate);
    };
  }, [userId, session?.access_token, pathname, router]);

  if (loading || !userId) return null;
  if (validationFailed && !validatedUser) {
    return <p role="alert" className="p-8">Unable to check your session. Reconnect and reload this page.</p>;
  }
  if (validatedUser !== userId) return null;

  return children;
}
