import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // On Render every request arrives through one proxy. Trusting it makes
  // req.ip the visitor's address, so the login rate limit is per person.
  app.set('trust proxy', 1);

  // Validate every request body against its DTO and drop unknown properties.
  // transform: true turns query strings like "?page=2" into numbers.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Only the deployed client may call the API from a browser.
  // CLIENT_URL can list several origins separated by commas.
  const origins = process.env.CLIENT_URL?.split(',').map((o) => o.trim());
  app.enableCors({ origin: origins?.length ? origins : true });

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
