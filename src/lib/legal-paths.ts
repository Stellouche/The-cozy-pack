export const legalPaths = {privacy: '/privacy', terms: '/terms'} as const;
export type LegalPageKind = keyof typeof legalPaths;
