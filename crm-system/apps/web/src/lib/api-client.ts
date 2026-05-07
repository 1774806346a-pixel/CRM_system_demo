export function createApiClient(apiBaseUrl: string) {
  return {
    apiBaseUrl,
    async get<T>(path: string, fallback: () => Promise<T> | T): Promise<T> {
      try {
        const response = await fetch(`${apiBaseUrl}${path}`);
        if (!response.ok) {
          throw new Error(`GET ${path} failed`);
        }
        return (await response.json()) as T;
      } catch {
        return await fallback();
      }
    },
    async post<T>(path: string, body: unknown, fallback: () => Promise<T> | T): Promise<T> {
      try {
        const response = await fetch(`${apiBaseUrl}${path}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(body)
        });
        if (!response.ok) {
          throw new Error(`POST ${path} failed`);
        }
        return (await response.json()) as T;
      } catch {
        return await fallback();
      }
    }
  };
}
