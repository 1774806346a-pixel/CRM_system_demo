import type { PropsWithChildren } from "react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { readStoredSession, writeStoredSession } from "./auth-storage";
import type { AuthSession } from "./auth-types";

type AuthStatus = "bootstrapping" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: AuthSession["user"] | null;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toRequestUrl(input: RequestInfo | URL) {
  if (typeof input === "string") {
    return input;
  }

  if (input instanceof URL) {
    return input.toString();
  }

  return input.url;
}

function buildHeaders(headers?: HeadersInit, accessToken?: string) {
  const nextHeaders = new Headers(headers);
  if (accessToken && !nextHeaders.has("Authorization")) {
    nextHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  return nextHeaders;
}

async function readResponseMessage(response: Response) {
  try {
    const payload = (await response.json()) as { message?: string };
    return payload.message ?? "Request failed";
  } catch {
    return "Request failed";
  }
}

export function AuthProvider(props: PropsWithChildren<{ apiBaseUrl: string }>) {
  const nativeFetchRef = useRef(globalThis.fetch.bind(globalThis));
  const sessionRef = useRef<AuthSession | null>(null);
  const refreshInFlightRef = useRef<Promise<AuthSession | null> | null>(null);
  const [status, setStatus] = useState<AuthStatus>("bootstrapping");
  const [session, setSession] = useState<AuthSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  function applySession(nextSession: AuthSession | null) {
    sessionRef.current = nextSession;
    setSession(nextSession);
    writeStoredSession(nextSession);
    setStatus(nextSession ? "authenticated" : "unauthenticated");
  }

  async function refreshSession(refreshToken: string) {
    if (refreshInFlightRef.current) {
      return refreshInFlightRef.current;
    }

    refreshInFlightRef.current = (async () => {
      const response = await nativeFetchRef.current(`${props.apiBaseUrl}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ refreshToken })
      });

      if (!response.ok) {
        applySession(null);
        return null;
      }

      const nextSession = (await response.json()) as AuthSession;
      setError(null);
      applySession(nextSession);
      return nextSession;
    })().finally(() => {
      refreshInFlightRef.current = null;
    });

    return refreshInFlightRef.current;
  }

  useEffect(() => {
    let active = true;
    const storedSession = readStoredSession();

    if (!storedSession) {
      applySession(null);
      return;
    }

    sessionRef.current = storedSession;
    setSession(storedSession);
    setStatus("bootstrapping");

    nativeFetchRef.current(`${props.apiBaseUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${storedSession.accessToken}`
      }
    })
      .then(async (response) => {
        if (!active) {
          return;
        }

        if (response.ok) {
          setError(null);
          applySession(storedSession);
          return;
        }

        if (response.status === 401) {
          await refreshSession(storedSession.refreshToken);
          return;
        }

        applySession(null);
      })
      .catch(() => {
        if (active) {
          applySession(null);
        }
      });

    return () => {
      active = false;
    };
  }, [props.apiBaseUrl]);

  useEffect(() => {
    const originalFetch = nativeFetchRef.current;

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = toRequestUrl(input);
      const isApiRequest = url.startsWith(props.apiBaseUrl);
      const isAuthRequest = /\/auth\/(login|refresh|logout)$/.test(url);

      if (!isApiRequest || isAuthRequest) {
        return originalFetch(input, init);
      }

      const currentSession = sessionRef.current;
      const firstResponse = await originalFetch(input, {
        ...init,
        headers: buildHeaders(init?.headers, currentSession?.accessToken)
      });

      if (firstResponse.status !== 401 || !currentSession?.refreshToken) {
        return firstResponse;
      }

      const nextSession = await refreshSession(currentSession.refreshToken);
      if (!nextSession) {
        return firstResponse;
      }

      return originalFetch(input, {
        ...init,
        headers: buildHeaders(init?.headers, nextSession.accessToken)
      });
    }) as typeof fetch;

    return () => {
      globalThis.fetch = originalFetch;
    };
  }, [props.apiBaseUrl]);

  async function login(email: string, password: string) {
    setError(null);

    const response = await nativeFetchRef.current(`${props.apiBaseUrl}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email,
        password
      })
    });

    if (!response.ok) {
      setError(await readResponseMessage(response));
      throw new Error("login-failed");
    }

    const nextSession = (await response.json()) as AuthSession;
    applySession(nextSession);
  }

  async function logout() {
    const currentSession = sessionRef.current;

    if (currentSession) {
      try {
        await nativeFetchRef.current(`${props.apiBaseUrl}/auth/logout`, {
          method: "POST",
          headers: buildHeaders(
            {
              "Content-Type": "application/json"
            },
            currentSession.accessToken
          ),
          body: JSON.stringify({
            refreshToken: currentSession.refreshToken
          })
        });
      } catch {
        // Clear local session even if the API call fails.
      }
    }

    setError(null);
    applySession(null);
  }

  return (
    <AuthContext.Provider
      value={{
        status,
        user: session?.user ?? null,
        error,
        login,
        logout
      }}
    >
      {props.children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
