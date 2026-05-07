import { ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import type { AuthUser } from "../auth/auth.types.js";
import type { ActorProfile, Permission, ResourceAccessContext } from "./iam.types.js";

const ROLE_PERMISSIONS: Record<ActorProfile["role"], Permission[]> = {
  Admin: [
    "lead.create",
    "lead.read",
    "account.read-360",
    "opportunity.create",
    "opportunity.update-stage",
    "audit.read"
  ],
  MarketingOps: ["lead.create", "lead.read", "account.read-360"],
  SDR: ["lead.create", "lead.read", "account.read-360"],
  AE: ["lead.read", "account.read-360", "opportunity.create", "opportunity.update-stage"],
  Manager: ["lead.read", "account.read-360", "opportunity.create", "opportunity.update-stage", "audit.read"],
  RevOps: [
    "lead.create",
    "lead.read",
    "account.read-360",
    "opportunity.create",
    "opportunity.update-stage",
    "audit.read"
  ]
};

const ACTOR_DIRECTORY: ActorProfile[] = [
  {
    id: "user_admin_001",
    email: "dev@crm.local",
    name: "Local Developer",
    role: "Admin",
    teamId: "team-ops",
    dataScope: "global"
  },
  {
    id: "user_revops_001",
    email: "ops@crm.local",
    name: "Demo Ops",
    role: "RevOps",
    teamId: "team-ops",
    dataScope: "global"
  },
  {
    id: "user_mops_001",
    email: "mops@crm.local",
    name: "Marketing Ops",
    role: "MarketingOps",
    teamId: "team-growth",
    dataScope: "global"
  },
  {
    id: "user_sdr_001",
    email: "sdr@crm.local",
    name: "Pod Alpha SDR",
    role: "SDR",
    teamId: "team-revenue-alpha",
    dataScope: "self"
  },
  {
    id: "user_ae_001",
    email: "ae@crm.local",
    name: "Pod Alpha AE",
    role: "AE",
    teamId: "team-revenue-alpha",
    dataScope: "self"
  },
  {
    id: "user_mgr_001",
    email: "manager@crm.local",
    name: "Pod Alpha Manager",
    role: "Manager",
    teamId: "team-revenue-alpha",
    dataScope: "team"
  },
  {
    id: "user_sdr_beta_001",
    email: "beta-sdr@crm.local",
    name: "Pod Beta SDR",
    role: "SDR",
    teamId: "team-revenue-beta",
    dataScope: "self"
  }
];

@Injectable()
export class IamService {
  private readonly actorsById = new Map(ACTOR_DIRECTORY.map((actor) => [actor.id, actor]));

  isEnforced() {
    return process.env.IAM_ENFORCED === "true";
  }

  resolveActor(user: AuthUser): ActorProfile {
    const actor = this.actorsById.get(user.id);
    if (!actor) {
      throw new UnauthorizedException(`IAM actor profile for ${user.id} is not configured`);
    }

    return actor;
  }

  getActorById(id: string) {
    return this.actorsById.get(id) ?? null;
  }

  assertPermission(actor: ActorProfile, permission: Permission) {
    const permissions = ROLE_PERMISSIONS[actor.role];
    if (!permissions.includes(permission)) {
      throw new ForbiddenException(`${actor.role} cannot perform ${permission}`);
    }
  }

  assertDataScope(actor: ActorProfile, resource: ResourceAccessContext) {
    if (actor.dataScope === "global") {
      return;
    }

    if (actor.dataScope === "team") {
      if (resource.teamId && resource.teamId === actor.teamId) {
        return;
      }

      throw new ForbiddenException(`${actor.role} cannot access ${resource.resourceType}:${resource.resourceId}`);
    }

    if (resource.ownerId && resource.ownerId === actor.id) {
      return;
    }

    throw new ForbiddenException(`${actor.role} cannot access ${resource.resourceType}:${resource.resourceId}`);
  }
}
