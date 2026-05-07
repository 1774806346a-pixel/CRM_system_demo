import { useEffect, useState } from "react";
import { RouterApp } from "./app/router";
import { AuthProvider } from "./features/auth/auth-context";

export function App() {
  const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";
  const mode = import.meta.env.MODE;
  const [healthStatus, setHealthStatus] = useState("loading");

  useEffect(() => {
    let active = true;

    fetch(`${apiBaseUrl}/health`)
      .then(async (response) => {
        const data = await response.json();
        if (active) {
          setHealthStatus(data.status ?? "unknown");
        }
      })
      .catch(() => {
        if (active) {
          setHealthStatus("unreachable");
        }
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl]);

  return (
    <AuthProvider apiBaseUrl={apiBaseUrl}>
      <RouterApp apiBaseUrl={apiBaseUrl} mode={mode} healthStatus={healthStatus} />
    </AuthProvider>
  );
}
