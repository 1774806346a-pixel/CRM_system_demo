export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface AuthSessionResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresInSeconds: number;
  refreshTokenExpiresInSeconds: number;
}

export interface RefreshTokenRecord {
  jti: string;
  userId: string;
  expiresAt: number;
}

export interface AccessTokenPayload extends AuthUser {
  sub: string;
  type: "access";
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  sub: string;
  email: string;
  name: string;
  type: "refresh";
  jti: string;
  iat: number;
  exp: number;
}
