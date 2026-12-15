// Remplace Workspace.tsx dans le build de campagne (VITE_RELEASE=yes), où l’espace candidat n’est jamais affiché.
export const routes: { path: string }[] = []
export function Workspace(_: { route: string }) { return null }
