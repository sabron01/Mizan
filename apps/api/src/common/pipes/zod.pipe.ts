import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common'
import type { ZodTypeAny } from 'zod'

@Injectable()
export class ZodPipe implements PipeTransform {
  constructor(private readonly schema: ZodTypeAny) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value)
    if (!result.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Les données envoyées sont invalides.',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.') || '(racine)',
          code: issue.code.toUpperCase(),
          message: issue.message,
        })),
      })
    }
    return result.data
  }
}
