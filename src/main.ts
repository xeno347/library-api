// src/main.ts
import 'dotenv/config'; // <--- Ensure this is line 1
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

// library-api/src/main.ts
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Add this:
  app.enableCors({
    origin: 'http://localhost:3000', // Your Next.js URL
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  await app.listen(3001);
}
bootstrap();