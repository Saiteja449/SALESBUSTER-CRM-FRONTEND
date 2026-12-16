import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";

export function useLiveOrganization() {
  const { currentUser, isAuthenticated, fetchOrganization } = useAuth();
  const enabled = Boolean(isAuthenticated && currentUser?.organizationId);
  const [status, setStatus] = useState(enabled ? "loading" : "ready");
  const refresh = useCallback(async () => {
    if (!enabled) return;
    setStatus("loading");
    const live = await fetchOrganization();
    setStatus(live ? "ready" : "error");
  }, [enabled, fetchOrganization]);
  useEffect(() => { refresh(); }, [refresh]);
  return { status: enabled ? status : "ready", refresh };
}
