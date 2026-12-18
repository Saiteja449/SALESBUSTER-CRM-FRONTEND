/**
 * Merges cached/server dashboard performersList with the live allUsers roster
 * so newly added (or removed) sales representatives appear immediately even when
 * serverDashboardData is cached, while preserving existing performance metrics.
 */
export const mergePerformersWithRoster = ({
  serverPerformersList,
  computedPerformersList = [],
  allUsers = [],
}) => {
  const safeComputed = Array.isArray(computedPerformersList)
    ? computedPerformersList
    : [];

  if (!Array.isArray(serverPerformersList)) {
    return safeComputed;
  }

  const salesReps = (Array.isArray(allUsers) ? allUsers : []).filter(
    (user) => user && user.role === "Sales Representative"
  );

  // Non-manager roles skip fetchUsers(), leaving allUsers empty; preserve server list.
  if (salesReps.length === 0) {
    return serverPerformersList;
  }

  const computedById = new Map();
  const computedByEmail = new Map();
  safeComputed.forEach((p) => {
    const pid = p?.id ?? p?._id;
    if (pid !== undefined && pid !== null) {
      computedById.set(String(pid), p);
    }
    if (p?.email) {
      computedByEmail.set(String(p.email).toLowerCase(), p);
    }
  });

  const serverById = new Map();
  const serverByEmail = new Map();
  const serverByName = new Map();
  serverPerformersList.forEach((p) => {
    const pid = p?.id ?? p?._id;
    if (pid !== undefined && pid !== null) {
      serverById.set(String(pid), p);
    }
    if (p?.email) {
      serverByEmail.set(String(p.email).toLowerCase(), p);
    }
    if (p?.name) {
      serverByName.set(String(p.name).toLowerCase(), p);
    }
  });

  return salesReps
    .map((user) => {
      const userId = user.id ?? user._id;
      const userIdStr =
        userId !== undefined && userId !== null ? String(userId) : "";
      const emailKey = user.email ? String(user.email).toLowerCase() : "";
      const nameKey = user.name ? String(user.name).toLowerCase() : "";

      const serverMatch =
        (userIdStr && serverById.get(userIdStr)) ||
        (emailKey && serverByEmail.get(emailKey)) ||
        (nameKey && serverByName.get(nameKey)) ||
        null;

      const computedMatch =
        (userIdStr && computedById.get(userIdStr)) ||
        (emailKey && computedByEmail.get(emailKey)) ||
        null;

      if (serverMatch) {
        return {
          ...serverMatch,
          id: userId ?? serverMatch.id ?? serverMatch._id,
          name: user.name || serverMatch.name,
          email: user.email || serverMatch.email,
          phone: user.phone || user.mobile || serverMatch.phone || "",
          role: user.role || serverMatch.role,
        };
      }

      if (computedMatch) {
        return computedMatch;
      }

      return {
        id: userId,
        name: user.name || (user.email ? user.email.split("@")[0] : "Sales Rep"),
        email: user.email || "",
        phone: user.phone || user.mobile || "",
        role: user.role,
        assigned: 0,
        won: 0,
        callsMade: 0,
        conversionRate: 0,
        fwCompletionRate: 80,
        responseTime: "--",
        activityScore: 0,
      };
    })
    .sort((a, b) => (b.won || 0) - (a.won || 0));
};
