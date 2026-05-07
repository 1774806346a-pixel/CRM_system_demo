import type { AuthUser } from "../auth/auth.types.js";
import type { TenantContext } from "../tenant/tenant.entity.js";
import type { ActorProfile } from "./iam.types.js";

export interface IamRequest {
  headers: {
    authorization?: string;
    "x-request-id"?: string;
  };
  body: Record<string, unknown>;
  params: Record<string, string>;
  query: Record<string, string | string[] | undefined>;
  tenant?: TenantContext;
  authUser?: AuthUser;
  actor?: ActorProfile;
}
