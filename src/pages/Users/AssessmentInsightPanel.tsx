import { Button } from "@mui/material";
import { useNavigate } from "react-router-dom";
import StatusChip from "@core/templates/PageShell/StatusChip";

function formatDate(value?: string) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

type Props = {
  dossier: any;
  loading?: boolean;
  compact?: boolean;
  onOpenResult?: (id: string) => void;
};

export default function AssessmentInsightPanel({
  dossier,
  compact = false,
  onOpenResult,
}: Props) {
  const navigate = useNavigate();
  if (!dossier) return null;

  const latest = dossier.latest;
  const insight = latest?.insight;
  const goals =
    dossier.aggregated?.goals?.length
      ? dossier.aggregated.goals
      : insight?.goals || [];
  const conditions =
    dossier.aggregated?.conditions?.length
      ? dossier.aggregated.conditions
      : insight?.conditions || [];
  const lifestyle = insight?.lifestyle || [];
  const sales = insight?.salesSuggestions || [];
  const topTags = insight?.topTags || [];

  return (
    <div className="assessment-dossier">
      <div className="assessment-dossier__stats">
        <article className="member-panel assessment-dossier__stat">
          <p className="page-shell__kicker">Assessments</p>
          <h2>{dossier.assessmentCount || 0}</h2>
          <p>Completed for this account</p>
        </article>
        <article className="member-panel assessment-dossier__stat">
          <p className="page-shell__kicker">Main goals</p>
          <h2>{goals.length}</h2>
          <p>Health priorities from quiz</p>
        </article>
        <article className="member-panel assessment-dossier__stat">
          <p className="page-shell__kicker">Concerns</p>
          <h2>{conditions.length}</h2>
          <p>Diseases / conditions flagged</p>
        </article>
        <article className="member-panel assessment-dossier__stat">
          <p className="page-shell__kicker">Sales picks</p>
          <h2>{insight?.salesStats?.recommendationCount || 0}</h2>
          <p>
            {insight?.salesStats?.inStoreCount || 0} in store ·{" "}
            {insight?.salesStats?.buyFromMarketCount || 0} market
          </p>
        </article>
      </div>

      {insight?.dossierSummary ? (
        <section className="member-panel">
          <h2>Sales brief</h2>
          <p className="assessment-dossier__brief">{insight.dossierSummary}</p>
          {latest?.createdAt ? (
            <p className="assessment-dossier__meta">
              Latest assessment · {formatDate(latest.createdAt)}
              {latest.profile
                ? ` · ${`${latest.profile.firstName || ""} ${
                    latest.profile.lastName || ""
                  }`.trim()}`
                : ""}
            </p>
          ) : null}
        </section>
      ) : (
        <section className="member-panel">
          <StatusChip label="No assessment completed yet" tone="warn" />
        </section>
      )}

      {latest ? (
        <div className="assessment-dossier__grid">
          <section className="member-panel">
            <h2>Main goals</h2>
            <div className="chip-row">
              {goals.length ? (
                goals.map((item: any) => (
                  <StatusChip
                    key={item.key}
                    label={
                      item.count && item.count > 1
                        ? `${item.label} ×${item.count}`
                        : item.label
                    }
                    tone="ok"
                  />
                ))
              ) : (
                <StatusChip label="No goals selected" tone="warn" />
              )}
            </div>
          </section>

          <section className="member-panel">
            <h2>Diseases & concerns</h2>
            <div className="chip-row">
              {conditions.length ? (
                conditions.map((item: any) => (
                  <StatusChip
                    key={item.key}
                    label={
                      item.count && item.count > 1
                        ? `${item.label} ×${item.count}`
                        : item.label
                    }
                    tone="danger"
                  />
                ))
              ) : (
                <StatusChip label="No conditions flagged" tone="ok" />
              )}
            </div>
          </section>

          <section className="member-panel">
            <h2>Lifestyle signals</h2>
            <div className="chip-row">
              {lifestyle.length ? (
                lifestyle.slice(0, compact ? 8 : 16).map((item: any) => (
                  <StatusChip
                    key={`${item.questionKey}-${item.key}`}
                    label={item.label}
                    tone="info"
                  />
                ))
              ) : (
                <StatusChip label="No lifestyle flags" tone="warn" />
              )}
            </div>
          </section>

          <section className="member-panel">
            <h2>Focus tags</h2>
            <div className="chip-row">
              {topTags.length ? (
                topTags.map((item: any) => (
                  <StatusChip
                    key={item.key}
                    label={`${item.label} · ${item.score}`}
                    tone="info"
                  />
                ))
              ) : (
                <StatusChip label="No tag scores" tone="warn" />
              )}
            </div>
          </section>
        </div>
      ) : null}

      {sales.length ? (
        <section className="member-panel">
          <h2>Suggest these to increase sales</h2>
          <p className="assessment-dossier__meta">
            Pitch in-store SKUs first. Market items show demand you can stock.
          </p>
          <div className="assessment-dossier__sales">
            {sales.map((item: any) => (
              <article
                key={item.key || item.name}
                className="assessment-dossier__sale-card"
              >
                <div className="assessment-dossier__sale-head">
                  <strong>{item.name}</strong>
                  <StatusChip
                    label={item.inStore ? "In store" : "Buy from market"}
                    tone={item.inStore ? "ok" : "warn"}
                  />
                </div>
                {item.group ? (
                  <p className="assessment-dossier__meta">{item.group}</p>
                ) : null}
                {item.description ? <p>{item.description}</p> : null}
                <p className="assessment-dossier__pitch">{item.pitch}</p>
                {item.inStore && item.product?.id ? (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() =>
                      navigate(`/store/products/${item.product.id}`)
                    }
                  >
                    Open product
                  </Button>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {!compact && insight?.answerBreakdown?.length ? (
        <section className="member-panel">
          <h2>Full answer map</h2>
          <div className="assessment-dossier__answers">
            {insight.answerBreakdown.map((row: any) => (
              <div key={row.questionKey} className="assessment-dossier__answer-row">
                <div>
                  <StatusChip
                    label={row.category}
                    tone={
                      row.category === "condition"
                        ? "danger"
                        : row.category === "goal"
                          ? "ok"
                          : "info"
                    }
                  />
                  <strong style={{ marginLeft: 8 }}>{row.question}</strong>
                </div>
                <div className="chip-row" style={{ marginTop: 8 }}>
                  {row.answers.map((answer: any) => (
                    <StatusChip
                      key={`${row.questionKey}-${answer.key}`}
                      label={answer.label}
                      tone="info"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {!compact && dossier.history?.length ? (
        <section className="member-panel">
          <h2>Assessment history</h2>
          <div className="assessment-dossier__history">
            {dossier.history.map((row: any) => (
              <div key={row.id} className="assessment-dossier__history-row">
                <div>
                  <strong>{formatDate(row.createdAt)}</strong>
                  <p className="assessment-dossier__meta">
                    {(row.goals || []).map((g: any) => g.label).join(", ") ||
                      "No goals"}
                    {" · "}
                    {(row.conditions || []).length
                      ? `${row.conditions.length} concern(s)`
                      : "No concerns"}
                  </p>
                </div>
                {onOpenResult ? (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => onOpenResult(row.id)}
                  >
                    Details
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
