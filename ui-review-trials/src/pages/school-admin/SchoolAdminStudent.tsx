// School admin (or super admin) → one student's full progress.
import { ArrowLeft, UserX } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { schoolStudentDetail, type StudentDetail } from "@/api/portal";
import { StudentProgressView } from "@/components/rai/StudentProgressView";
import { EmptyState, GlassPanel, RaiButton } from "@/components/rai/ui";
import { useSchoolScope } from "./scope";
import { PageSkeleton } from "@/components/ui/Skeleton";

export function SchoolAdminStudent() {
  const { studentId = "" } = useParams<{ studentId: string }>();
  const { orgId } = useSchoolScope();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<StudentDetail | null | undefined>(undefined);

  useEffect(() => {
    setDetail(undefined);
    schoolStudentDetail(studentId, orgId).then(setDetail).catch(() => setDetail(null));
  }, [studentId, orgId]);

  return (
    <>
      <RaiButton size="sm" variant="soft" className="mb-4" icon={<ArrowLeft className="w-4 h-4" />} onClick={() => navigate(-1)}>
        Back
      </RaiButton>
      {detail === undefined && <PageSkeleton tiles={4} panels={2} />}
      {detail === null && <GlassPanel><EmptyState icon={UserX} title="Student not found" /></GlassPanel>}
      {detail && <StudentProgressView detail={detail} />}
    </>
  );
}
