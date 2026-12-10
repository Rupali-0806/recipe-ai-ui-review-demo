// The page frame for the student's own pages (home, progress, badges, profile…):
// one layout for every look (ui/StudentFrame), styled by the look that is on.
import type { ReactNode } from "react";
import { StudentFrame } from "@/ui/StudentFrame";

export function StudentPage(props: { children: ReactNode; bar?: ReactNode; center?: ReactNode; wide?: boolean }) {
  return <StudentFrame bar={props.bar} wide={props.wide}>{props.children}</StudentFrame>;
}
