import {
  changePasswordSchema,
  createUserSchema,
  resetPasswordSchema,
} from '@mizan/shared'

const baseUser = {
  email: 'agent@tataouine.tn',
  firstName: 'Ali',
  lastName: 'Ben',
  roles: ['reader'],
}

describe('politique de mot de passe', () => {
  it('accepte un mot de passe conforme (12 caractères, 4 classes)', () => {
    expect(
      changePasswordSchema.safeParse({ currentPassword: 'x', newPassword: 'Mizan@2026!+' }).success,
    ).toBe(true)
  })

  it('refuse un mot de passe trop court', () => {
    expect(changePasswordSchema.safeParse({ currentPassword: 'x', newPassword: 'Mi@2026' }).success).toBe(
      false,
    )
  })

  it('refuse un mot de passe sans majuscule, chiffre ou caractère spécial', () => {
    for (const password of ['mizan@2026!aa', 'Mizan@aaaaaa!', 'Mizan2026aaaa', 'Mizan@']) {
      expect(changePasswordSchema.safeParse({ currentPassword: 'x', newPassword: password }).success).toBe(
        false,
      )
    }
  })

  it('applique la même politique à la création de compte', () => {
    expect(createUserSchema.safeParse({ ...baseUser, password: 'faible' }).success).toBe(false)
    expect(createUserSchema.safeParse({ ...baseUser, password: 'Mizan@2026!+' }).success).toBe(true)
  })

  it('applique la politique à la réinitialisation administrateur', () => {
    expect(resetPasswordSchema.safeParse({ password: 'faible' }).success).toBe(false)
    expect(resetPasswordSchema.safeParse({}).success).toBe(true)
  })
})
