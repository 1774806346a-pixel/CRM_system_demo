import { Controller, Get, Inject, Param, Query } from "@nestjs/common";
import { ContactGraphService } from "./contact-graph.service.js";

@Controller("contact-graph")
export class ContactGraphController {
  constructor(@Inject(ContactGraphService) private readonly contactGraphService: ContactGraphService) {}

  @Get(":accountId")
  getGraph(@Param("accountId") accountId: string, @Query("stage") stage?: string) {
    return this.contactGraphService.getGraph(accountId, stage);
  }
}
