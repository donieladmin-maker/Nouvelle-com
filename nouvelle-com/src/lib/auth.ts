// Module d'authentification simplifié
// Gère la session admin via cookie neon_auth_session
// Les pages de connexion (/connexion, /inscription) définissent ce cookie
// Le middleware.ts protège la route /admin

// Fonction utilitaire pour vérifier si l'utilisateur est connecté
export function isAdminConnected(): boolean {
  if (typeof window === "undefined") return false;
  const regex = /neon_auth_session=([^;]+)/;
  const cookie = document.cookie.match(regex);
  return !!cookie;
}

// Exporter aussi sous le nom isAdmin pour compatibilité avec les anciens imports
export { isAdminConnected as isAdmin };