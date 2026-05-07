export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role?: "Admin" | "MarketingOps" | "SDR" | "AE" | "Manager" | "RevOps";
}

export interface AuthSession {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresInSeconds: number;
  refreshTokenExpiresInSeconds: number;
}
