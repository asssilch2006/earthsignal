import { Navigate } from "react-router";

interface NotFoundRouteProps {
  fallbackTo?: string;
}

/**
 * Unknown paths redirect cleanly to the Overview screen (/).
 * This is a fallback redirect, not a 4th screen.
 */
export function NotFoundRoute({ fallbackTo = "/" }: NotFoundRouteProps) {
  return <Navigate to={fallbackTo} replace />;
}

export default NotFoundRoute;
