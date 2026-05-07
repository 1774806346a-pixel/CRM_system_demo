import { Inject, Injectable } from "@nestjs/common";
import type { AccountEntity } from "../account/account.entity.js";
import { TenantQueryService } from "../tenant/tenant-query.service.js";
import { DomainStrategy } from "./match-strategies/domain-strategy.js";
import { NameFuzzyStrategy } from "./match-strategies/name-fuzzy-strategy.js";

interface MatchCandidate {
  accountId: string;
  accountName: string;
  confidence: number;
  reason: string;
}

interface RebindRequest {
  tenantId?: string;
  leadId: string;
  targetAccountId: string;
  reason: string;
}

@Injectable()
export class AccountMatchService {
  private readonly accounts: AccountEntity[] = [
    {
      id: "acct_acme_global",
      tenantId: "tenant-dev",
      name: "Acme Consulting",
      normalizedName: "acme consulting",
      normalizedNameHash: "acme-consulting-hash",
      website: "https://acme.example.com",
      domain: "acme.example.com",
      industry: "IT Services",
      region: "CN-East",
      accountTier: "A",
      sourceSystem: "seed",
      sourceRecordId: "acct_acme_global",
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null
    },
    {
      id: "acct_acme_china",
      tenantId: "tenant-dev",
      name: "Acme Consulting China",
      normalizedName: "acme consulting china",
      normalizedNameHash: "acme-consulting-china-hash",
      website: "https://china.acme.example.com",
      domain: "china.acme.example.com",
      industry: "IT Services",
      region: "CN-South",
      accountTier: "B",
      sourceSystem: "seed",
      sourceRecordId: "acct_acme_china",
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null
    },
    {
      id: "acct_beta_data",
      tenantId: "tenant-dev",
      name: "Beta Data Systems",
      normalizedName: "beta data systems",
      normalizedNameHash: "beta-data-systems-hash",
      website: "https://beta.example.com",
      domain: "beta.example.com",
      industry: "Data Platform",
      region: "CN-North",
      accountTier: "A",
      sourceSystem: "seed",
      sourceRecordId: "acct_beta_data",
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null
    }
  ];

  private readonly conflictQueue: Array<RebindRequest & { queuedAt: string }> = [];

  constructor(
    @Inject(DomainStrategy) private readonly domainStrategy: DomainStrategy,
    @Inject(NameFuzzyStrategy) private readonly nameFuzzyStrategy: NameFuzzyStrategy,
    @Inject(TenantQueryService) private readonly tenantQuery: TenantQueryService
  ) {}

  findMatches(companyName?: string, domain?: string) {
    const tenantAccounts = this.tenantQuery.filter(this.accounts);
    const domainMatches = this.domainStrategy.match(tenantAccounts, domain);
    if (domainMatches.length === 1) {
      return {
        matched: true,
        confidence: domainMatches[0].confidence,
        reason: domainMatches[0].reason,
        candidates: this.toCandidates(domainMatches)
      };
    }

    if (domainMatches.length > 1) {
      return {
        matched: false,
        confidence: domainMatches[0].confidence,
        reason: "domain-ambiguous",
        candidates: this.toCandidates(domainMatches)
      };
    }

    const fuzzyMatches = this.nameFuzzyStrategy.match(tenantAccounts, companyName);
    if (fuzzyMatches.length === 1) {
      return {
        matched: true,
        confidence: fuzzyMatches[0].confidence,
        reason: fuzzyMatches[0].reason,
        candidates: this.toCandidates(fuzzyMatches)
      };
    }

    if (fuzzyMatches.length > 1) {
      return {
        matched: false,
        confidence: fuzzyMatches[0].confidence,
        reason: "name-ambiguous",
        candidates: this.toCandidates(fuzzyMatches)
      };
    }

    return {
      matched: false,
      confidence: 0,
      reason: "unmatched",
      candidates: [] as MatchCandidate[]
    };
  }

  queueManualRebind(input: RebindRequest) {
    const queuedRecord = {
      ...input,
      tenantId: input.tenantId ?? this.tenantQuery.currentTenantId(),
      queuedAt: new Date().toISOString()
    };

    this.conflictQueue.push(queuedRecord);

    return {
      conflictQueued: true,
      queuedRecord
    };
  }

  getConflictQueueSize() {
    return this.conflictQueue.length;
  }

  private toCandidates(
    matches: Array<{ account: AccountEntity; confidence: number; reason: string }>
  ): MatchCandidate[] {
    return matches.map((match) => ({
      accountId: match.account.id,
      accountName: match.account.name,
      confidence: match.confidence,
      reason: match.reason
    }));
  }
}
