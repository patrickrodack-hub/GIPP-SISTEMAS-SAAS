/**
 * Helper centralizado para foto de perfil exclusiva do Portal de Membros.
 *
 * REGRA DE ISOLAMENTO:
 * - Quando o membro altera a foto no Portal de Membros, salvamos exclusivamente em `foto_portal`.
 * - A foto oficial do Cadastro de Membros (`foto` / `fotoUrl`) NUNCA é alterada pelo portal.
 * - Se o membro NÃO tiver `foto_portal` definida, o Portal de Membros reconhece e exibe
 *   automaticamente a foto oficial do Cadastro de Membros (`foto` / `fotoUrl`).
 */

export function hasCustomPortalPhoto(member: any): boolean {
  return Boolean(
    member &&
      typeof member.foto_portal === 'string' &&
      member.foto_portal.trim().length > 0
  );
}

export function getMemberPortalPhoto(member: any): string {
  if (!member) return '';
  if (hasCustomPortalPhoto(member)) {
    return member.foto_portal.trim();
  }
  return member.foto || member.fotoUrl || '';
}

export function getMemberOfficialPhoto(member: any): string {
  if (!member) return '';
  return member.foto || member.fotoUrl || '';
}

export function getMemberPortalPhotoCacheKey(member: any): string {
  const id = member?.id || 'current';
  if (hasCustomPortalPhoto(member)) {
    return `user_${id}_foto_portal`;
  }
  return `user_${id}_foto`;
}
