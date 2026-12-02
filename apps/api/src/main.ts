import { NestFactory } from '@nestjs/core'
import { ConfigService } from '@nestjs/config'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import { AppModule } from './app.module'
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter'
import { requestContextMiddleware } from './common/request-context'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  const config = app.get(ConfigService)

  app.use(requestContextMiddleware())
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(cookieParser())

  const origins = (config.get<string>('WEB_URL') ?? 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)

  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  })

  app.setGlobalPrefix('api/v1')
  app.useGlobalFilters(new AllExceptionsFilter())
  app.enableShutdownHooks()

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Mizan API')
      .setDescription(
        "API de gestion des compteurs d'eau, des factures et des redevances d'assainissement — Municipalité de Tataouine.",
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build(),
  )
  SwaggerModule.setup('api/docs', app, document)

  const port = Number(config.get('API_PORT') ?? 3001)
  await app.listen(port)
  // eslint-disable-next-line no-console
  console.log(`[mizan] API prête sur http://localhost:${port}/api/v1 (docs: /api/docs)`)
}

void bootstrap()
