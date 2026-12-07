import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  // GET / - health check used by Render and the e2e tests
  @Get()
  health() {
    return { status: 'ok', service: 'trippass-api' };
  }
}
