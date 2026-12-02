import {
  PERMISSION_CATALOG,
  ROLE_CODES,
  ROLE_DEFAULT_PERMISSIONS,
} from '@mizan/shared'

describe('matrice RBAC par défaut', () => {
  const catalog = new Set(PERMISSION_CATALOG.map((permission) => permission.code))

  it('ne référence que des permissions du catalogue', () => {
    for (const role of ROLE_CODES) {
      for (const permission of ROLE_DEFAULT_PERMISSIONS[role]) {
        expect(catalog.has(permission)).toBe(true)
      }
    }
  })

  it("interdit à l'agent financier de valider une facture", () => {
    expect(ROLE_DEFAULT_PERMISSIONS.finance_agent).toContain('invoices.create')
    expect(ROLE_DEFAULT_PERMISSIONS.finance_agent).not.toContain('invoices.validate')
    expect(ROLE_DEFAULT_PERMISSIONS.finance_agent).not.toContain('invoices.delete')
  })

  it('donne au responsable de service la validation des factures', () => {
    expect(ROLE_DEFAULT_PERMISSIONS.service_manager).toContain('invoices.validate')
    expect(ROLE_DEFAULT_PERMISSIONS.service_manager).not.toContain('invoices.create')
  })

  it('ne donne aucun droit de création au profil lecture', () => {
    const reader = ROLE_DEFAULT_PERMISSIONS.reader
    for (const forbidden of [
      'users.create',
      'users.update',
      'users.delete',
      'roles.manage',
      'settings.manage',
      'meters.create',
      'readings.create',
      'invoices.create',
      'invoices.validate',
      'invoices.delete',
    ] as const) {
      expect(reader).not.toContain(forbidden)
    }
  })

  it("réserve la gestion des comptes et des rôles à l'administrateur", () => {
    for (const permission of ['users.create', 'users.update', 'users.delete', 'roles.manage'] as const) {
      const holders = ROLE_CODES.filter((role) => ROLE_DEFAULT_PERMISSIONS[role].includes(permission))
      expect(holders).toEqual(['admin'])
    }
  })

  it("n'accorde l'audit qu'à l'administrateur et au responsable de service", () => {
    const holders = ROLE_CODES.filter((role) => ROLE_DEFAULT_PERMISSIONS[role].includes('audit.read'))
    expect(holders.sort()).toEqual(['admin', 'service_manager'])
  })
})
