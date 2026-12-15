export const workspacePaths = [
  '#espace',
  '#offres',
  '#smart-cv',
  '#candidatures',
  '#actions',
  '#entretiens',
] as const

export type WorkspacePath = (typeof workspacePaths)[number]

export function isWorkspaceRoute(hash: string): hash is WorkspacePath {
  return (workspacePaths as readonly string[]).includes(hash)
}
