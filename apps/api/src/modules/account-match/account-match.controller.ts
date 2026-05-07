import { Body, Controller, Get, Inject, Post, Query } from "@nestjs/common";
import { AccountMatchService } from "./account-match.service.js";

@Controller("account-match")
export class AccountMatchController {
  constructor(@Inject(AccountMatchService) private readonly accountMatchService: AccountMatchService) {}

  @Get()
  findMatches(@Query("companyName") companyName?: string, @Query("domain") domain?: string) {
    return this.accountMatchService.findMatches(companyName, domain);
  }

  @Post("rebind")
  rebind(@Body() body: { leadId: string; targetAccountId: string; reason: string }) {
    return this.accountMatchService.queueManualRebind(body);
  }
}
