import { SetMetadata } from "@nestjs/common";
import { IAM_PERMISSION_METADATA_KEY, IAM_SCOPE_METADATA_KEY } from "./iam.constants.js";
import type { Permission } from "./iam.types.js";

export interface ScopeRequirement {
  resourceType: "lead" | "account" | "opportunity";
  lookup:
    | {
        kind: "param";
        key: string;
      }
    | {
        kind: "body-owner";
        key: string;
      };
}

export const RequirePermission = (permission: Permission) =>
  SetMetadata(IAM_PERMISSION_METADATA_KEY, permission);

export const RequireScope = (requirement: ScopeRequirement) =>
  SetMetadata(IAM_SCOPE_METADATA_KEY, requirement);
