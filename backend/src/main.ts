import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors(); // allow React frontend to connect
  await app.listen(process.env.PORT ?? 4000);
}
bootstrap();
