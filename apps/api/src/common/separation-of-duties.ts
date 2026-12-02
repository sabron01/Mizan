import { ForbiddenException } from '@nestjs/common'

export const SELF_VALIDATION_FORBIDDEN = 'SELF_VALIDATION_FORBIDDEN'

/**
 * Séparation des tâches (E2.6) : l'auteur d'un document ne peut jamais le valider,
 * même s'il possède la permission de validation. Le contrôle est réutilisé par
 * tous les modules à validation (factures, assainissement, rapprochement…).
 */
export function assertNotSelfValidation(actorId: string, creatorId: string | null | undefined): void {
  if (creatorId && actorId === creatorId) {
    throw new ForbiddenException({
      code: SELF_VALIDATION_FORBIDDEN,
      message:
        'Vous ne pouvez pas valider un document que vous avez créé. Un autre agent habilité doit effectuer la validation.',
    })
  }
}
