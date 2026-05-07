import { Injectable } from "@nestjs/common";
import type { AccountEntity } from "../../account/account.entity.js";

@Injectable()
export class DomainStrategy {
  match(accounts: AccountEntity[], domain?: string) {
    const normalizedDomain = domain?.trim().toLowerCase();
    if (!normalizedDomain) {
      return [];
    }

    return accounts
      .filter((account) => account.domain?.toLowerCase() === normalizedDomain)
      .map((account) => ({
        account,
        confidence: 0.98,
        reason: "domain-exact"
      }));
  }
}
