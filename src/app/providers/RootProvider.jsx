import React from "react";
import { AuthProvider } from "../../features/auth/AuthContext.jsx";
import { LeadsProvider } from "../../features/leads/LeadsContext.jsx";
import { NotificationProvider } from "../../features/notifications/NotificationContext.jsx";
import { DashboardProvider } from "../../features/dashboard/DashboardContext.jsx";
import { WhatsAppToastProvider } from "../../features/whatsapp/WhatsAppToastContext.jsx";
import { SupportModalProvider } from "../../features/support/SupportModalContext.jsx";

export default function RootProvider({ children }) {
  return (
    <AuthProvider>
      <LeadsProvider>
        <NotificationProvider>
          <DashboardProvider>
            <WhatsAppToastProvider>
              <SupportModalProvider>
                {children}
              </SupportModalProvider>
            </WhatsAppToastProvider>
          </DashboardProvider>
        </NotificationProvider>
      </LeadsProvider>
    </AuthProvider>
  );
}

