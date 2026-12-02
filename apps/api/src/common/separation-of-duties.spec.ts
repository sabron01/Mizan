import { ForbiddenException } from '@nestjs/common'

import { SELF_VALIDATION_FORBIDDEN, assertNotSelfValidation } from './separation-of-duties'

describe('séparation des tâches', () => {
  it('autorise un valideur différent du créateur', () => {
    expect(() => assertNotSelfValidation('validator', 'creator')).not.toThrow()
  })

  it('autorise la validation quand le créateur est inconnu (données historiques)', () => {
    expect(() => assertNotSelfValidation('validator', null)).not.toThrow()
  })

  it("refuse la validation par le créateur avec un code d'erreur explicite", () => {
    try {
      assertNotSelfValidation('same-user', 'same-user')
      fail('une ForbiddenException était attendue')
    } catch (error) {
      expect(error).toBeInstanceOf(ForbiddenException)
      expect((error as ForbiddenException).getResponse()).toMatchObject({
        code: SELF_VALIDATION_FORBIDDEN,
      })
    }
  })
})
