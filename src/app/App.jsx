import { useEffect } from "react";
import { BrowserRouter } from "react-router-dom";
import RootProvider from "./providers/RootProvider.jsx";
import useThemeStore from "../shared/store/themeStore.js";
import AppRoutes from "./routes/AppRoutes.jsx";

export default function App() {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
  }, [theme]);

  return (
    <BrowserRouter basename="/crm/in">
      <RootProvider>
        <AppRoutes />
      </RootProvider>
    </BrowserRouter>
  );
}
