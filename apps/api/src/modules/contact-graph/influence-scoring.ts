import { Injectable } from "@nestjs/common";

@Injectable()
export class InfluenceScoring {
  score(roleLabel: string, interactionStrength: number) {
    const roleWeight =
      roleLabel === "IT Director"
        ? 90
        : roleLabel === "Procurement Manager"
          ? 70
          : roleLabel === "Business Sponsor"
            ? 80
            : 50;

    return Math.min(100, roleWeight + interactionStrength);
  }
}
