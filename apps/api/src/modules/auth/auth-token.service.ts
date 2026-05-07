import { Injectable, UnauthorizedException } from "@nestjs/common";
import { loadAppConfig } from "@crm/config";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { AccessTokenPayload, AuthUser, RefreshTokenPayload } from "./auth.types.js";

type JwtHeader = {
  alg: "HS256";
  typ: "JWT";
};

const JWT_HEADER: JwtHeader = {
  alg: "HS256",
  typ: "JWT"
};

function parseDurationMs(rawValue: string, fallbackMs: number) {
  const trimmed = rawValue.trim();
  const match = trimmed.match(/^(\d+)(ms|s|m|h|d)$/i);

  if (!match) {
    return fallbackMs;
  }

  const value = Number(match[1]);
  const unit = match[2].toLowerCase();

  switch (unit) {
    case "ms":
      return value;
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    case "d":
      return value * 24 * 60 * 60 * 1000;
    default:
      return fallbackMs;
  }
}

function encodeSegment(value: object) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function decodeSegment<T>(value: string) {
  return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as T;
}

function createSignature(input: string, secret: string) {
  return createHmac("sha256", secret).update(input).digest();
}

function assertSignature(token: string, signature: string, secret: string) {
  const expected = createSignature(token, secret);
  const actual = Buffer.from(signature, "base64url");

  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    throw new UnauthorizedException("Invalid token signature");
  }
}

@Injectable()
export class AuthTokenService {
  private readonly config = loadAppConfig();
  private readonly accessSecret =
    this.config.jwtAccessSecret || (this.config.nodeEnv === "production" ? "" : "dev-access-secret");
  private readonly refreshSecret =
    this.config.jwtRefreshSecret || (this.config.nodeEnv === "production" ? "" : "dev-refresh-secret");
  private readonly accessTtlMs = parseDurationMs(this.config.jwtAccessTtl, 15 * 60 * 1000);
  private readonly refreshTtlMs = parseDurationMs(this.config.jwtRefreshTtl, 7 * 24 * 60 * 60 * 1000);

  getAccessTokenExpiresInSeconds() {
    return Math.floor(this.accessTtlMs / 1000);
  }

  getRefreshTokenExpiresInSeconds() {
    return Math.floor(this.refreshTtlMs / 1000);
  }

  issueAccessToken(user: AuthUser) {
    return this.signToken(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        type: "access"
      },
      this.accessSecret,
      this.accessTtlMs
    );
  }

  issueRefreshToken(user: AuthUser, jti: string) {
    return this.signToken(
      {
        sub: user.id,
        email: user.email,
        name: user.name,
        type: "refresh",
        jti
      },
      this.refreshSecret,
      this.refreshTtlMs
    );
  }

  verifyAccessToken(token: string) {
    const payload = this.verifyToken<AccessTokenPayload>(token, this.accessSecret);
    if (payload.type !== "access") {
      throw new UnauthorizedException("Unexpected token type");
    }

    return payload;
  }

  verifyRefreshToken(token: string) {
    const payload = this.verifyToken<RefreshTokenPayload>(token, this.refreshSecret);
    if (payload.type !== "refresh" || !payload.jti) {
      throw new UnauthorizedException("Unexpected token type");
    }

    return payload;
  }

  private signToken(payload: Record<string, string>, secret: string, ttlMs: number) {
    const issuedAtSeconds = Math.floor(Date.now() / 1000);
    const expiresAtSeconds = Math.floor((Date.now() + ttlMs) / 1000);
    const tokenPayload = {
      ...payload,
      iat: issuedAtSeconds,
      exp: expiresAtSeconds
    };
    const encodedHeader = encodeSegment(JWT_HEADER);
    const encodedPayload = encodeSegment(tokenPayload);
    const signingInput = `${encodedHeader}.${encodedPayload}`;
    const signature = createSignature(signingInput, secret).toString("base64url");

    return `${signingInput}.${signature}`;
  }

  private verifyToken<T extends { exp: number }>(token: string, secret: string) {
    const segments = token.split(".");
    if (segments.length !== 3) {
      throw new UnauthorizedException("Malformed token");
    }

    const [encodedHeader, encodedPayload, signature] = segments;
    const header = decodeSegment<JwtHeader>(encodedHeader);
    if (header.alg !== "HS256" || header.typ !== "JWT") {
      throw new UnauthorizedException("Unsupported token");
    }

    assertSignature(`${encodedHeader}.${encodedPayload}`, signature, secret);
    const payload = decodeSegment<T>(encodedPayload);

    if (payload.exp * 1000 <= Date.now()) {
      throw new UnauthorizedException("Token expired");
    }

    return payload;
  }
}
