import { Inject, Injectable, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";
import { loadAppConfig } from "@crm/config";
import { randomUUID } from "node:crypto";
import { AuthTokenService } from "./auth-token.service.js";
import type { AuthSessionResponse, AuthUser, RefreshTokenRecord } from "./auth.types.js";

type LocalAccount = AuthUser & {
  password: string;
};

const LOCAL_ACCOUNTS: LocalAccount[] = [
  {
    id: "user_admin_001",
    email: "dev@crm.local",
    name: "Local Developer",
    password: "devpass123"
  },
  {
    id: "user_revops_001",
    email: "ops@crm.local",
    name: "Demo Ops",
    password: "opsdemo123"
  },
  {
    id: "user_mops_001",
    email: "mops@crm.local",
    name: "Marketing Ops",
    password: "mopspass123"
  },
  {
    id: "user_sdr_001",
    email: "sdr@crm.local",
    name: "Pod Alpha SDR",
    password: "sdrpass123"
  },
  {
    id: "user_ae_001",
    email: "ae@crm.local",
    name: "Pod Alpha AE",
    password: "aepass123"
  },
  {
    id: "user_mgr_001",
    email: "manager@crm.local",
    name: "Pod Alpha Manager",
    password: "managerpass123"
  }
];

@Injectable()
export class AuthService {
  private readonly config = loadAppConfig();
  private readonly refreshTokens = new Map<string, RefreshTokenRecord>();
  private readonly accountsByEmail = new Map(LOCAL_ACCOUNTS.map((account) => [account.email, account]));
  private readonly accountsById = new Map(LOCAL_ACCOUNTS.map((account) => [account.id, account]));

  constructor(@Inject(AuthTokenService) private readonly authTokenService: AuthTokenService) {}

  login(email: string, password: string) {
    if (this.config.nodeEnv === "production") {
      throw new ServiceUnavailableException("Password login is disabled in production. Use SSO.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const account = this.accountsByEmail.get(normalizedEmail);

    if (!account || account.password !== password) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return this.createSession(account);
  }

  refresh(refreshToken: string) {
    const payload = this.authTokenService.verifyRefreshToken(refreshToken);
    const activeToken = this.refreshTokens.get(payload.jti);

    if (!activeToken || activeToken.userId !== payload.sub || activeToken.expiresAt <= Date.now()) {
      this.refreshTokens.delete(payload.jti);
      throw new UnauthorizedException("Refresh token is invalid or expired");
    }

    const account = this.accountsById.get(payload.sub);
    if (!account) {
      this.refreshTokens.delete(payload.jti);
      throw new UnauthorizedException("Account not found");
    }

    this.refreshTokens.delete(payload.jti);
    return this.createSession(account);
  }

  logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      try {
        const payload = this.authTokenService.verifyRefreshToken(refreshToken);
        if (payload.sub === userId) {
          this.refreshTokens.delete(payload.jti);
        }
      } catch {
        // Logout is best-effort for invalid refresh tokens.
      }
    } else {
      for (const [jti, activeToken] of this.refreshTokens.entries()) {
        if (activeToken.userId === userId) {
          this.refreshTokens.delete(jti);
        }
      }
    }

    return { success: true };
  }

  authenticateAccessToken(accessToken: string) {
    const payload = this.authTokenService.verifyAccessToken(accessToken);
    const account = this.accountsById.get(payload.sub);

    if (!account) {
      throw new UnauthorizedException("Account not found");
    }

    return this.toAuthUser(account);
  }

  getSsoProviders() {
    return {
      mode: this.config.nodeEnv === "production" ? "sso" : "local",
      localLoginEnabled: this.config.nodeEnv !== "production",
      providers: [
        {
          id: "enterprise-sso",
          label: "Enterprise SSO",
          enabled: false
        }
      ],
      localAccounts:
        this.config.nodeEnv === "production"
          ? []
          : LOCAL_ACCOUNTS.map((account) => ({
              email: account.email,
              password: account.password,
              name: account.name
            }))
    };
  }

  private createSession(account: LocalAccount): AuthSessionResponse {
    this.cleanupExpiredRefreshTokens();

    const user = this.toAuthUser(account);
    const jti = randomUUID();
    const refreshToken = this.authTokenService.issueRefreshToken(user, jti);

    this.refreshTokens.set(jti, {
      jti,
      userId: account.id,
      expiresAt: Date.now() + this.authTokenService.getRefreshTokenExpiresInSeconds() * 1000
    });

    return {
      user,
      accessToken: this.authTokenService.issueAccessToken(user),
      refreshToken,
      accessTokenExpiresInSeconds: this.authTokenService.getAccessTokenExpiresInSeconds(),
      refreshTokenExpiresInSeconds: this.authTokenService.getRefreshTokenExpiresInSeconds()
    };
  }

  private cleanupExpiredRefreshTokens() {
    const now = Date.now();
    for (const [jti, activeToken] of this.refreshTokens.entries()) {
      if (activeToken.expiresAt <= now) {
        this.refreshTokens.delete(jti);
      }
    }
  }

  private toAuthUser(account: LocalAccount): AuthUser {
    return {
      id: account.id,
      email: account.email,
      name: account.name
    };
  }
}
