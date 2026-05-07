import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InfluenceScoring } from "./influence-scoring.js";

const contactGraphFixture = {
  accountId: "acct_dev_001",
  contacts: [
    {
      id: "contact_dev_001",
      fullName: "Li Wei",
      roleLabel: "IT Director",
      interactionStrength: 8
    },
    {
      id: "contact_dev_002",
      fullName: "Chen Yu",
      roleLabel: "Business Sponsor",
      interactionStrength: 5
    }
  ]
};

@Injectable()
export class ContactGraphService {
  constructor(@Inject(InfluenceScoring) private readonly influenceScoring: InfluenceScoring) {}

  private readonly contacts = contactGraphFixture.contacts.map((contact) => ({ ...contact }));
  private graphVersionCounter = 1;

  getGraph(accountId: string, stage = "QUALIFIED") {
    if (accountId !== contactGraphFixture.accountId) {
      throw new NotFoundException(`Contact graph for account ${accountId} not found`);
    }

    const nodes = this.contacts.map((contact) => ({
      id: contact.id,
      label: contact.fullName,
      roleLabel: contact.roleLabel,
      interactionStrength: contact.interactionStrength,
      influenceScore: this.influenceScoring.score(contact.roleLabel, contact.interactionStrength)
    }));

    const edges = [
      {
        from: "contact_dev_001",
        to: "contact_dev_002",
        relation: "works-with"
      }
    ];

    const coveredRoles = Array.from(new Set(nodes.map((node) => node.roleLabel)));
    const missingRoles = ["Procurement Manager"].filter((role) => !coveredRoles.includes(role));
    const recommendedContacts =
      stage === "QUALIFIED"
        ? nodes.filter((node) => node.roleLabel === "IT Director" || node.roleLabel === "Business Sponsor")
        : nodes.filter((node) => node.roleLabel === "Business Sponsor");

    return {
      accountId,
      nodes,
      edges,
      coverage: coveredRoles,
      missingRoles,
      recommendedContacts,
      graphVersion: `v${this.graphVersionCounter}`,
      updatedAt: new Date().toISOString()
    };
  }

  mergeContacts(sourceId: string, targetId: string) {
    const sourceIndex = this.contacts.findIndex((contact) => contact.id === sourceId);
    const target = this.contacts.find((contact) => contact.id === targetId);

    if (sourceIndex >= 0 && target) {
      target.interactionStrength += this.contacts[sourceIndex].interactionStrength;
      this.contacts.splice(sourceIndex, 1);
      this.graphVersionCounter += 1;
    }
  }

  changeRole(contactId: string, roleLabel: string) {
    const target = this.contacts.find((contact) => contact.id === contactId);
    if (target) {
      target.roleLabel = roleLabel;
      this.graphVersionCounter += 1;
    }
  }
}
