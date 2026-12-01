import { useNavigate } from "react-router-dom";
import { Button, Skeleton } from "@mui/material";
import PageShell from "@core/templates/PageShell";
import StatusChip from "@core/templates/PageShell/StatusChip";
import { useGetAllAssessmentResultsQuery } from "redux/api/assessment/assessmentResultApi";
import "../Users.css";

function formatDate(value?: string) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

export default function AssessmentResults() {
  const navigate = useNavigate();
  const { data, isLoading, isFetching, refetch } =
    useGetAllAssessmentResultsQuery({ page: 1, page_size: 50 });
  const results = data?.results || [];

  return (
    <PageShell
      kicker="Users"
      title="Assessment results"
      subtitle="See each member’s goals, diseases/concerns, and the products to pitch for more sales."
      actions={
        <div className="users-section-nav">
          <Button variant="outlined" onClick={() => navigate("/users")}>
            All users
          </Button>
          <Button variant="outlined" onClick={() => refetch()} disabled={isFetching}>
            Refresh
          </Button>
        </div>
      }
    >
      {isLoading ? (
        <Skeleton variant="rounded" height={220} />
      ) : results.length === 0 ? (
        <section className="member-panel">
          <StatusChip label="No assessment results yet" tone="warn" />
          <p style={{ marginTop: 12 }}>
            Results appear here after a member completes the supplements
            assessment in the app.
          </p>
        </section>
      ) : (
        <div className="profiles-grid">
          {results.map((row: any) => {
            const userName = row.user
              ? `${row.user.firstName || ""} ${row.user.lastName || ""}`.trim() ||
                row.user.email
              : "Unknown user";
            const profileName = row.profile
              ? `${row.profile.firstName || ""} ${row.profile.lastName || ""}`.trim()
              : "";
            const goals = row.insight?.goals || [];
            const conditions = row.insight?.conditions || [];
            const sales = row.insight?.salesSuggestions || [];
            return (
              <section key={row.id} className="member-panel">
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div>
                    <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{userName}</h2>
                    <p className="assessment-dossier__meta">
                      {profileName ? `Profile · ${profileName}` : "Profile"} ·{" "}
                      {formatDate(row.createdAt)}
                    </p>
                  </div>
                  <div className="users-section-nav">
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() =>
                        navigate(`/users/assessment-results/${row.id}`)
                      }
                    >
                      Full dossier
                    </Button>
                    {row.user?.id ? (
                      <Button
                        size="small"
                        variant="contained"
                        onClick={() => navigate(`/members/${row.user.id}`)}
                      >
                        Open user
                      </Button>
                    ) : null}
                  </div>
                </div>

                {row.insight?.dossierSummary ? (
                  <p className="assessment-dossier__brief">
                    {row.insight.dossierSummary}
                  </p>
                ) : row.summary ? (
                  <p style={{ marginTop: 10 }}>{row.summary}</p>
                ) : null}

                <div style={{ marginTop: 12 }}>
                  <p className="page-shell__kicker">Goals</p>
                  <div className="chip-row">
                    {goals.length ? (
                      goals.map((item: any) => (
                        <StatusChip key={item.key} label={item.label} tone="ok" />
                      ))
                    ) : (
                      <StatusChip label="No goals" tone="warn" />
                    )}
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <p className="page-shell__kicker">Diseases / concerns</p>
                  <div className="chip-row">
                    {conditions.length ? (
                      conditions.slice(0, 8).map((item: any) => (
                        <StatusChip
                          key={item.key}
                          label={item.label}
                          tone="danger"
                        />
                      ))
                    ) : (
                      <StatusChip label="No conditions" tone="ok" />
                    )}
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <p className="page-shell__kicker">Pitch these</p>
                  <div className="chip-row">
                    {sales.length ? (
                      sales.slice(0, 6).map((item: any) => (
                        <StatusChip
                          key={`${row.id}-${item.key || item.name}`}
                          label={`${item.name}${
                            item.buyFromMarket
                              ? " · market"
                              : item.inStore
                                ? " · store"
                                : ""
                          }`}
                          tone={item.buyFromMarket ? "warn" : "ok"}
                        />
                      ))
                    ) : (
                      <StatusChip label="No suggestions" tone="warn" />
                    )}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
