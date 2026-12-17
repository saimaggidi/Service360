import React, { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import {
  superAdminApi,
  superAdminAuthStorage,
} from "../shared-components/superadmin-api";

export function SuperAdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    let active = true;
    const token = superAdminAuthStorage.getToken();
    if (!token) {
      void router.navigate({ to: "/abhimanyu/superadmin/login" });
      return;
    }

    superAdminApi
      .me()
      .then((user) => {
        if (!active) return;
        superAdminAuthStorage.setSession(token, user);
        setVerified(true);
      })
      .catch(() => {
        if (!active) return;
        superAdminAuthStorage.clear();
        void router.navigate({ to: "/abhimanyu/superadmin/login" });
      });

    return () => {
      active = false;
    };
  }, [router]);

  if (!verified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-200">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
          Verifying Super Admin session...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
