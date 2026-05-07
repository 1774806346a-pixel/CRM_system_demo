import { SetMetadata } from "@nestjs/common";
import { AUDIT_METADATA_KEY } from "./audit.constants.js";

export interface AuditConfig {
  action: string;
  resourceType: string;
}

export const Audit = (config: AuditConfig) => SetMetadata(AUDIT_METADATA_KEY, config);
