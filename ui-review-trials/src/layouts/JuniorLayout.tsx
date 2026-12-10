// The shell for the student's own pages (progress, badges, insights) in either
// rebuilt look — the junior world and top bar, or the middle or senior frame —
// plus everything StudentLayout carries for
// students — the teacher-notes bell, the first-visit onboarding and the
// teacher-feedback popup.
import { Outlet } from "react-router-dom";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { TeacherFeedbackPopup } from "@/components/student/TeacherFeedbackPopup";
import { TeacherNotes } from "@/components/student/TeacherNotes";
import { StudentPage } from "@/ui/StudentPage";

export function JuniorLayout() {
  return (
    <StudentPage bar={<TeacherNotes />}>
      <OnboardingModal />
      <TeacherFeedbackPopup />
      {/* Badges and insights still use the shared panels; at night those sit on bright paper. */}
      <div className="k-paper"><Outlet /></div>
    </StudentPage>
  );
}
