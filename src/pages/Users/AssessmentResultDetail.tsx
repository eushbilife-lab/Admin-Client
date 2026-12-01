import { useNavigate, useParams } from "react-router-dom";
import { Button, Skeleton } from "@mui/material";
import PageShell from "@core/templates/PageShell";
import StatusChip from "@core/templates/PageShell/StatusChip";
import { useGetAssessmentResultQuery } from "redux/api/assessment/assessmentResultApi";
import AssessmentInsightPanel from "./AssessmentInsightPanel";
import "./Users.css";

export default function AssessmentResultDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: result, isLoading } = useGetAssessmentResultQuery(id || "", {
    skip: !id,
  });

  const userName = result?.user
    ? `${result.user.firstName || ""} ${result.user.lastName || ""}`.trim() ||
      result.user.email
    : "Assessment";

  const dossier = result
    ? {
        assessmentCount: 1,
        latest: {
          id: result.id,
          createdAt: result.createdAt,
          summary: result.summary,
          answers: result.answers,
          tagScores: result.tagScores,
          recommendations: result.recommendations,
          groups: result.groups,
          profile: result.profile,
          insight: result.insight,
        },
        aggregated: {
          goals: result.insight?.goals || [],
          conditions: result.insight?.conditions || [],
        },
        history: [],
      }
    : null;

  return (
    <PageShell
      kicker="Users"
      title={userName}
      subtitle="Full assessment dossier — goals, conditions, lifestyle, and sales suggestions."
      actions={
        <div className="users-section-nav">
          <Button
            variant="outlined"
            onClick={() => navigate("/users/assessment-results")}
          >
            All results
          </Button>
          {result?.user?.id ? (
            <Button
              variant="contained"
              onClick={() => navigate(`/members/${result.user.id}`)}
            >
              Open user
            </Button>
          ) : null}
        </div>
      }
    >
      {isLoading ? <Skeleton variant="rounded" height={320} /> : null}
      {!isLoading && !result ? (
        <section className="member-panel">
          <StatusChip label="Assessment not found" tone="danger" />
        </section>
      ) : null}
      {dossier ? <AssessmentInsightPanel dossier={dossier} /> : null}
    </PageShell>
  );
}
