import React, { useEffect, useState, createContext, useContext, useCallback } from "react";
import axios from "axios";
import { API_ENDPOINTS } from "../utils/constants.js";
import { socket } from "../utils/socket.js";
import { isOrgAddonActive } from "../utils/addons.js";

// Token & Session Storage helpers (with backward-compatibility fallback)
const getStoredToken = () =>
  localStorage.getItem("salesbuster_token") || localStorage.getItem("kranthi_token");
const getStoredUser = () =>
  localStorage.getItem("salesbuster_session_user") || localStorage.getItem("kranthi_session_user");
const getStoredOrg = () =>
  localStorage.getItem("salesbuster_session_org") || localStorage.getItem("kranthi_session_org");

export const isTokenValid = (token) => {
  if (!token || typeof token !== "string" || token === "null" || token === "undefined") {
    return false;
  }
  try {
    const parts = token.split(".");
    if (parts.length === 3) {
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      const decoded = JSON.parse(jsonPayload);
      if (decoded.exp && decoded.exp * 1000 < Date.now()) {
        return false;
      }
    }
    return true;
  } catch (e) {
    return Boolean(token && token.length > 10);
  }
};

export const clearStoredAuth = () => {
  delete axios.defaults.headers.common["Authorization"];
  localStorage.removeItem("salesbuster_session_user");
  localStorage.removeItem("salesbuster_session_org");
  localStorage.removeItem("salesbuster_token");
  localStorage.removeItem("kranthi_session_user");
  localStorage.removeItem("kranthi_session_org");
  localStorage.removeItem("kranthi_token");
};

// Initialize default axios authorization header from stored token
const initialToken = getStoredToken();
if (initialToken && isTokenValid(initialToken)) {
  axios.defaults.headers.common["Authorization"] = `Bearer ${initialToken}`;
} else if (initialToken && !isTokenValid(initialToken)) {
  clearStoredAuth();
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [allUsers, setAllUsers] = useState([]);
  const [usersFetchStatus, setUsersFetchStatus] = useState("idle");

  const [currentUser, setCurrentUser] = useState(() => {
    const token = getStoredToken();
    if (!isTokenValid(token)) return null;
    const savedSession = getStoredUser();
    if (savedSession && savedSession !== "null" && savedSession !== "undefined") {
      try {
        return JSON.parse(savedSession);
      } catch (e) {
        console.error("Failed to parse saved session");
      }
    }
    return null;
  });

  const [organization, setOrganization] = useState(() => {
    const token = getStoredToken();
    if (!isTokenValid(token)) return null;
    const savedOrg = getStoredOrg();
    if (savedOrg && savedOrg !== "null" && savedOrg !== "undefined") {
      try {
        return JSON.parse(savedOrg);
      } catch (e) {
        console.error("Failed to parse saved organization");
      }
    }
    return null;
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const token = getStoredToken();
    if (!isTokenValid(token)) return false;
    const savedSession = getStoredUser();
    if (!savedSession || savedSession === "null" || savedSession === "undefined") {
      return false;
    }
    try {
      const parsed = JSON.parse(savedSession);
      return Boolean(parsed && (parsed.id || parsed._id || parsed.email));
    } catch {
      return false;
    }
  });

  const userRole = (currentUser?.role || "").toLowerCase();
  const isSalesPerson =
    userRole === "sales person" ||
    userRole === "sales representative" ||
    userRole === "sales_person" ||
    currentUser?.role === "Sales Representative";
  const isManager =
    Boolean(currentUser?.isOrgOwner) ||
    userRole === "sales manager" ||
    userRole === "super admin" ||
    userRole === "super_admin" ||
    currentUser?.role === "Sales Manager" ||
    currentUser?.role === "Super Admin";
  const isSuperAdmin =
    userRole === "super admin" ||
    userRole === "super_admin" ||
    currentUser?.role === "Super Admin";

  const logout = useCallback(() => {
    const orgId = organization?.id || organization?._id || currentUser?.organizationId;
    if (orgId) {
      try {
        socket.emit("leave_organization", orgId);
      } catch (err) {}
    }
    setCurrentUser(null);
    setOrganization(null);
    setIsAuthenticated(false);
    clearStoredAuth();
  }, [organization?.id, organization?._id, currentUser?.organizationId]);

  // Fetch users from backend (Managers & Admins only)
  const fetchUsers = useCallback(async () => {
    const token = getStoredToken();
    if (!token || !isTokenValid(token)) {
      setUsersFetchStatus("error");
      return;
    }

    // Sales representatives do NOT manage users or seats - skip API call entirely
    if (isSalesPerson && !isManager) {
      setUsersFetchStatus("success");
      return;
    }

    setUsersFetchStatus("loading");
    try {
      const response = await axios.get(API_ENDPOINTS.USERS.BASE, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const roleMap = {
        "sales manager": "Sales Manager",
        "sales person": "Sales Representative",
        super_admin: "Super Admin",
        user: "User",
      };

      const usersList = response.data.data || [];
      const formattedUsers = usersList.map((user) => ({
        id: user._id,
        name: user.name || user.email.split("@")[0],
        email: user.email,
        phone: user.phone || user.mobile || "",
        role: roleMap[user.role?.toLowerCase()] || user.role,
        status: user.status || "active",
        seatAccessPaused: Boolean(user.seatAccessPaused),
        avatar: (user.name || user.email).substring(0, 2).toUpperCase(),
      }));

      setAllUsers(formattedUsers);
      setUsersFetchStatus("success");

      // Update seat statistics if returned
      if (response.data.seats && organization) {
        const updatedOrg = {
          ...organization,
          seats: response.data.seats.totalSeats,
          totalSeats: response.data.seats.totalSeats,
          usedSeats: response.data.seats.usedSeats,
          remainingSeats: response.data.seats.remainingSeats,
          ...(response.data.organization || {}),
        };
        setOrganization(updatedOrg);
        localStorage.setItem("salesbuster_session_org", JSON.stringify(updatedOrg));
        localStorage.setItem("kranthi_session_org", JSON.stringify(updatedOrg));
      }
    } catch (error) {
      if (error.response?.status === 401) {
        logout();
        setUsersFetchStatus("error");
        return;
      }
      setUsersFetchStatus("error");
      console.error("Failed to fetch users:", error);
    }
  }, [isSalesPerson, isManager, logout, organization]);

  // Set up global Axios interceptor for 401 unauthorized / 404 deleted org / 403 suspension responses
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error.response?.status;
        const errData = error.response?.data;
        const url = error.config?.url || "";

        // Auto-logout when user or organization was deleted from DB or core auth session expired
        // Do NOT log the whole CRM out if a secondary integration (e.g. Instagram/Cashfree) returns 401
        const isCoreAuthRequest =
          url.includes("/organizations/my-org") ||
          url.includes("/auth/me") ||
          url.includes("/users/profile") ||
          (url.includes("/auth/") && !url.includes("/auth/login"));

        const isAuthError =
          (status === 401 && (errData?.forceLoggedOut || errData?.code === "SESSION_REVOKED")) ||
          (status === 401 && isCoreAuthRequest) ||
          errData?.organizationDeleted ||
          (status === 404 && url.includes("/organizations/my-org")) ||
          (status === 404 && typeof errData?.message === "string" && errData.message.toLowerCase().includes("organization not found"));

        if (status === 403 && errData?.seatAccessPaused) {
          logout();
          return Promise.reject(error);
        }

        const isLoginRequest = url.includes("/auth/login");

        if (isAuthError && !isLoginRequest) {
          console.warn("[Auth] User account or organization no longer exists in database. Logging out automatically.");
          logout();
          return Promise.reject(error);
        }

        if (
          status === 403 &&
          (errData?.accountSuspended ||
            errData?.organizationStatus ||
            errData?.subscriptionExpired)
        ) {
          if (errData?.subscriptionExpired) {
            setOrganization((prev) => {
              const updated = { ...(prev || {}), isExpired: true };
              localStorage.setItem("salesbuster_session_org", JSON.stringify(updated));
              localStorage.setItem("kranthi_session_org", JSON.stringify(updated));
              return updated;
            });
          }
          if (errData?.organizationStatus) {
            const newStatus = errData.organizationStatus;
            setOrganization((prev) => {
              const updated = { ...(prev || {}), status: newStatus };
              localStorage.setItem("salesbuster_session_org", JSON.stringify(updated));
              localStorage.setItem("kranthi_session_org", JSON.stringify(updated));
              return updated;
            });
          } else if (errData?.accountSuspended) {
            setOrganization((prev) => {
              const updated = { ...(prev || {}), status: "suspended" };
              localStorage.setItem("salesbuster_session_org", JSON.stringify(updated));
              localStorage.setItem("kranthi_session_org", JSON.stringify(updated));
              return updated;
            });
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptor);
    };
  }, [logout]);

  // Set up global Axios request interceptor to prevent requests when unauthenticated
  useEffect(() => {
    const reqInterceptor = axios.interceptors.request.use(
      (config) => {
        const url = config.url || "";
        const isPublicAuth =
          url.includes("/auth/login") ||
          url.includes("/auth/register") ||
          url.includes("/auth/forgot-password") ||
          url.includes("/auth/reset-password");

        if (!isPublicAuth && url.includes("/api/")) {
          const token = getStoredToken();
          if (!token || !isTokenValid(token)) {
            const controller = new AbortController();
            controller.abort("Unauthenticated: Protected request blocked");
            config.signal = controller.signal;
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    return () => {
      axios.interceptors.request.eject(reqInterceptor);
    };
  }, []);

  // Fetch full organization profile from backend (Managers & Admins only)
  const fetchOrganization = useCallback(async () => {
    const token = getStoredToken();
    if (!token || !isTokenValid(token)) return;

    // Sales representatives do NOT manage organization billing/addons/licenses
    if (isSalesPerson && !isManager) return;

    try {
      const res = await axios.get(API_ENDPOINTS.ORGANIZATIONS.MY_ORG, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success && res.data.data) {
        setOrganization(res.data.data);
        localStorage.setItem("salesbuster_session_org", JSON.stringify(res.data.data));
        localStorage.setItem("kranthi_session_org", JSON.stringify(res.data.data));
      }
    } catch (err) {
      const status = err.response?.status;
      if (status === 401 || status === 404 || err.response?.data?.organizationDeleted) {
        console.warn("[Auth] Organization deleted from database or user invalid. Logging out.");
        logout();
        return;
      }
      if (status === 403) {
        if (err.response.data?.subscriptionExpired) {
          setOrganization((prev) => {
            const updated = { ...(prev || {}), isExpired: true };
            localStorage.setItem("salesbuster_session_org", JSON.stringify(updated));
            localStorage.setItem("kranthi_session_org", JSON.stringify(updated));
            return updated;
          });
        }
        if (err.response.data?.organizationStatus) {
          const newStatus = err.response.data.organizationStatus;
          setOrganization((prev) => {
            const updated = { ...(prev || {}), status: newStatus };
            localStorage.setItem("salesbuster_session_org", JSON.stringify(updated));
            localStorage.setItem("kranthi_session_org", JSON.stringify(updated));
            return updated;
          });
        }
      }
    }
  }, [isSalesPerson, isManager, logout]);

  useEffect(() => {
    if (isAuthenticated) {
      const token = getStoredToken();
      if (token && isTokenValid(token)) {
        axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      } else {
        clearStoredAuth();
        setIsAuthenticated(false);
        return;
      }

      // Only Managers / Org Admins fetch users roster and organization profile
      if (isManager && !isSalesPerson) {
        fetchUsers();
        fetchOrganization();
      }

      const orgId = organization?.id || organization?._id || currentUser?.organizationId;
      const joinOrg = () => {
        if (orgId) {
          socket.emit("join_organization", orgId);
        }
      };

      joinOrg();
      socket.on("connect", joinOrg);

      const handleOrgUpdate = (updatedOrg) => {
        if (updatedOrg) {
          setOrganization((prev) => {
            const merged = { ...prev, ...updatedOrg };
            localStorage.setItem("salesbuster_session_org", JSON.stringify(merged));
            localStorage.setItem("kranthi_session_org", JSON.stringify(merged));
            return merged;
          });
        }
      };

      const handleForceLogout = (payload) => {
        if (!payload || payload.platform !== "web") return;
        const myUserId = String(currentUser?._id || currentUser?.id || "");
        if (!myUserId || String(payload.userId) !== myUserId) return;

        let mySessionId = null;
        try {
          const rawToken =
            localStorage.getItem("salesbuster_token") ||
            localStorage.getItem("kranthi_token") ||
            "";
          if (rawToken.includes(".")) {
            mySessionId = JSON.parse(atob(rawToken.split(".")[1]))?.sessionId || null;
          }
        } catch {
          // ignore decode error
        }

        if (mySessionId && payload.activeSessionId && mySessionId === payload.activeSessionId) {
          return;
        }

        console.warn("[Auth] Force logout received via socket:", payload.reason);
        logout();
      };

      const handleSeatAccessPaused = () => logout();

      socket.on("organization_updated", handleOrgUpdate);
      socket.on("force_logout", handleForceLogout);
      socket.on("seat_access_paused", handleSeatAccessPaused);
      return () => {
        socket.off("connect", joinOrg);
        socket.off("organization_updated", handleOrgUpdate);
        socket.off("force_logout", handleForceLogout);
        socket.off("seat_access_paused", handleSeatAccessPaused);
      };
    }
  }, [isAuthenticated, organization?.id, organization?._id, currentUser?.organizationId]);

  // Authentication using credentials
  const login = async (email, password) => {
    try {
      const response = await axios.post(
        API_ENDPOINTS.AUTH.LOGIN,
        {
          email,
          password,
          clientType: "web",
        },
        {
          headers: {
            "x-client-platform": "web",
          },
        }
      );
      const data = response.data;

      if (data.success === false) {
        return { success: false, message: data.message || "Login failed" };
      }

      // Guest accounts are mobile-only and forbidden from web CRM access
      if (
        data.accountType === "guest" ||
        data.organization?.accountType === "guest"
      ) {
        return {
          success: false,
          noOrganization: true,
          code: "GUEST_WEB_ACCESS_DENIED",
          message:
            "It looks like you don't have an organization account yet. Subscribe to SalesBuster to get access.",
        };
      }

      const roleMap = {
        "sales manager": "Sales Manager",
        "sales person": "Sales Representative",
        super_admin: "Super Admin",
        user: "User",
      };

      const orgId = data.organization?.id || data.organization?._id || data.organizationId || null;
      const isSuperAdminRole = data.role?.toLowerCase() === "super_admin";

      if (!orgId && !data.organization && !isSuperAdminRole) {
        return {
          success: false,
          noOrganization: true,
          code: "NO_ORGANIZATION",
          message:
            "It looks like you don't have an organization account yet. Subscribe to SalesBuster to get access.",
        };
      }

      const userWithToken = {
        id: data._id,
        name: data.name || email.split("@")[0],
        email: data.email,
        phone: data.phone || data.mobile || "",
        role: roleMap[data.role?.toLowerCase()] || data.role,
        token: data.token,
        organizationId: orgId,
        tenantDbName: data.tenantDbName || null,
        isOrgOwner: !!data.organization?.isOrgOwner,
        avatar: data.name
          ? data.name.substring(0, 2).toUpperCase()
          : email.substring(0, 2).toUpperCase(),
      };

      // Set global axios Authorization header
      axios.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;

      setCurrentUser(userWithToken);
      setIsAuthenticated(true);
      localStorage.setItem("salesbuster_session_user", JSON.stringify(userWithToken));
      localStorage.setItem("salesbuster_token", data.token);
      localStorage.setItem("kranthi_session_user", JSON.stringify(userWithToken));
      localStorage.setItem("kranthi_token", data.token);

      if (data.organization) {
        setOrganization(data.organization);
        localStorage.setItem("salesbuster_session_org", JSON.stringify(data.organization));
        localStorage.setItem("kranthi_session_org", JSON.stringify(data.organization));
      } else {
        setOrganization(null);
        localStorage.removeItem("salesbuster_session_org");
        localStorage.removeItem("kranthi_session_org");
      }

      if (orgId) {
        socket.emit("join_organization", orgId);
      }

      return { success: true, user: userWithToken, organization: data.organization };
    } catch (error) {
      console.error("Login error:", error);
      const status = error.response?.status;
      const errData = error.response?.data;
      const message =
        errData?.message || "Network error connecting to server.";
      const success = errData?.success ?? false;
      const code = errData?.code || null;
      const lowerMsg = typeof message === "string" ? message.toLowerCase() : "";
      const noOrganization =
        code === "GUEST_WEB_ACCESS_DENIED" ||
        code === "NO_ORGANIZATION" ||
        status === 404 ||
        lowerMsg.includes("user not found") ||
        lowerMsg.includes("does not have a password set") ||
        lowerMsg.includes("guest accounts are mobile-only");
      return { success, message, code, noOrganization };
    }
  };


  const addSalesPerson = async (nameOrData, email, phone) => {
    try {
      let payload = {};
      if (typeof nameOrData === "object" && nameOrData !== null) {
        payload = {
          name: nameOrData.name,
          email: nameOrData.email,
          phone: nameOrData.phone || nameOrData.mobile,
          mobile: nameOrData.mobile || nameOrData.phone,
        };
      } else {
        payload = {
          name: nameOrData,
          email,
          phone,
          mobile: phone,
        };
      }

      const response = await axios.post(API_ENDPOINTS.USERS.BASE, payload);

      // Refresh the users list and seat counts
      await fetchUsers();
      return response.data;
    } catch (error) {
      console.error("Add salesperson error:", error);
      const errData = error.response?.data;
      const message =
        errData?.message || "Failed to add sales representative.";
      const err = new Error(message);
      err.seatLimitReached = !!errData?.seatLimitReached;
      err.subscriptionExpired = !!errData?.subscriptionExpired;
      throw err;
    }
  };

  const deleteSalesPerson = async (userId) => {
    // Prevent self-deletion if logged in
    if (currentUser && currentUser.id === userId) {
      throw new Error(
        "You cannot delete your own logged-in representative account!",
      );
    }

    try {
      await axios.delete(`${API_ENDPOINTS.USERS.BASE}/${userId}`);
      // Refresh the users list and seat counts
      await fetchUsers();
    } catch (error) {
      console.error("Delete salesperson error:", error);
      const message =
        error.response?.data?.message ||
        "Could not delete this representative.";
      throw new Error(message);
    }
  };

  // Helper getters
  const usedSeats = allUsers.filter(
    (u) =>
      u.role === "Sales Representative" &&
      u.status !== "inactive" &&
      !u.seatAccessPaused
  ).length;
  const salesRepCount = usedSeats;
  const hasSalesPerson = salesRepCount >= 1;

  const isAiConfigured = Boolean(
    organization?.isAiConfigured ??
    organization?.aiSettings?.isAiConfigured ??
    false
  );
  const isOrgSetupComplete = hasSalesPerson && isAiConfigured;

  const totalSeats = organization?.seats || organization?.totalSeats || Math.max(1, usedSeats);
  const remainingSeats = Math.max(0, totalSeats - usedSeats);
  const isSeatLimitReached = usedSeats >= totalSeats;

  const isSubscriptionExpired = Boolean(
    organization?.isExpired ||
      (organization?.isTrial &&
        organization?.trialEndsAt &&
        new Date() > new Date(organization.trialEndsAt)) ||
      (organization?.subscriptionEndDate &&
        new Date() > new Date(organization.subscriptionEndDate))
  );

  const isAccountSuspended = Boolean(
    organization?.status === "suspended" || organization?.status === "inactive"
  );

  const isOrganizationBlocked = isAccountSuspended || isSubscriptionExpired;

  const hasWhatsAppCampaignsAddon = Boolean(
    isSuperAdmin || isOrgAddonActive(organization, "whatsappCampaigns")
  );

  const hasBIAnalystAddon = Boolean(
    isSuperAdmin || isOrgAddonActive(organization, "biAnalyst")
  );

  const hasTargetIntelligenceAddon = Boolean(
    isSuperAdmin || isOrgAddonActive(organization, "targetIntelligence")
  );

  const hasMarketingRoiAddon = Boolean(
    isSuperAdmin || isOrgAddonActive(organization, "marketingRoi")
  );

  const hasExtraAppConnectionsAddon = Boolean(
    isSuperAdmin || isOrgAddonActive(organization, "extraAppConnections")
  );

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        allUsers,
        usersFetchStatus,
        organization,
        setOrganization,
        totalSeats,
        usedSeats,
        salesRepCount,
        hasSalesPerson,
        isAiConfigured,
        isOrgSetupComplete,
        remainingSeats,
        isSeatLimitReached,
        isSubscriptionExpired,
        isAccountSuspended,
        isOrganizationBlocked,
        isSalesPerson,
        isManager,
        isSuperAdmin,
        hasWhatsAppCampaignsAddon,
        hasBIAnalystAddon,
        hasTargetIntelligenceAddon,
        hasMarketingRoiAddon,
        hasExtraAppConnectionsAddon,
        login,
        logout,
        fetchUsers,
        fetchOrganization,
        addSalesPerson,
        deleteSalesPerson,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
