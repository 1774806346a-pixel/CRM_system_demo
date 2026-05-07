import { Body, Controller, Get, Inject, Post, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, type AuthenticatedRequest } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";

@Controller("auth")
export class AuthController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Post("login")
  login(@Body() body: { email?: string; password?: string }) {
    return this.authService.login(body.email ?? "", body.password ?? "");
  }

  @Post("refresh")
  refresh(@Body() body: { refreshToken?: string }) {
    return this.authService.refresh(body.refreshToken ?? "");
  }

  @UseGuards(AuthGuard)
  @Post("logout")
  logout(@Req() request: AuthenticatedRequest, @Body() body: { refreshToken?: string }) {
    return this.authService.logout(request.authUser!.id, body.refreshToken);
  }

  @UseGuards(AuthGuard)
  @Get("me")
  me(@Req() request: AuthenticatedRequest) {
    return request.authUser;
  }

  @Get("sso/providers")
  getSsoProviders() {
    return this.authService.getSsoProviders();
  }
}
