// Which school the school-management pages act on. A school admin always
// works on their own school (orgId null, pages under /school-admin); the
// super admin opens the same pages for any school under
// /admin/schools/:orgId, and every API call then names that school.
import { createContext, useContext, type ReactNode } from "react";

export type SchoolScope = { orgId: string | null; base: string; schoolName?: string | null };

const Ctx = createContext<SchoolScope>({ orgId: null, base: "/school-admin" });

export function SchoolScopeProvider({ value, children }: { value: SchoolScope; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useSchoolScope = () => useContext(Ctx);
