import { useOutletContext } from "react-router-dom";
import type { User } from "../../types/travel";

/** The verified admin user, available to every page inside the admin layout. */
export function useAdmin(): User {
  return useOutletContext<{ admin: User }>().admin;
}
