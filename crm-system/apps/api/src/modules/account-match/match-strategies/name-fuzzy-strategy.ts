import { Injectable } from "@nestjs/common";
import type { AccountEntity } from "../../account/account.entity.js";

function normalizeName(value?: string | null) {
  return value?.trim().toLowerCase().replace(/\s+/g, " ") ?? "";
}

@Injectable()
export class NameFuzzyStrategy {
  match(accounts: AccountEntity[], companyName?: string) {
    const normalizedTarget = normalizeName(companyName);
    if (!normalizedTarget) {
      return [];
    }

    return accounts
      .filter((account) => {
        const normalizedAccountName = normalizeName(account.name);
        return (
          normalizedAccountName === normalizedTarget ||
          normalizedAccountName.includes(normalizedTarget) ||
          normalizedTarget.includes(normalizedAccountName)
        );
      })
      .map((account) => ({
        account,
        confidence: normalizeName(account.name) === normalizedTarget ? 0.85 : 0.72,
        reason: "name-fuzzy"
      }));
  }
}
