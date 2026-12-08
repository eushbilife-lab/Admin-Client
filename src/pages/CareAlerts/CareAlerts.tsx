import { useEffect, useState } from "react";
import PageShell from "@core/templates/PageShell";
import http from "services/http.service";
import ToasterService from "utils/toaster.util";
import "./CareAlerts.css";

type Channel = "inbox" | "push" | "both";
type SectionId = "water" | "low" | "high" | "weight";

type Person = {
  userId: string;
  profileId: string;
  name: string;
  email: string;
  remindersOn: boolean;
  detail: string;
};

type Section = {
  id: SectionId;
  label: string;
  hint: string;
  title: string;
  body: string;
  link: string;
  count: number;
  people: Person[];
};

type Report = {
  date: string;
  pushConfigured: boolean;
  scanned: number;
  capped: boolean;
  sections: Section[];
};

const CHANNELS: { id: Channel; label: string }[] = [
  { id: "both", label: "In-app and push" },
  { id: "inbox", label: "In-app only" },
  { id: "push", label: "Push only" },
];

function payloadOf(response: any): Report | null {
  return response?.data?.data || response?.data || null;
}

export default function CareAlerts() {
  const [date, setDate] = useState("");
  const [channel, setChannel] = useState<Channel>("both");
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState("");

  async function load(nextDate = date) {
    setLoading(true);
    try {
      const response = await http.get("/notifications/care", {
        params: nextDate ? { date: nextDate } : {},
      });
      const data = payloadOf(response);
      setReport(data);
      if (data?.date) setDate(data.date);
      setPicked({});
    } catch {
      setReport(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load("");
  }, []);

  function toggle(section: string, userId: string) {
    setPicked((current) => {
      const list = current[section] || [];
      const next = list.includes(userId)
        ? list.filter((id) => id !== userId)
        : [...list, userId];
      return { ...current, [section]: next };
    });
  }

  async function send(section: Section, userIds?: string[]) {
    setBusy(section.id);
    try {
      const response = await http.post("/notifications/care/send", {
        section: section.id,
        date: report?.date || date,
        channel,
        userIds,
      });
      const result = response?.data?.data || response?.data;
      const sent = Number(result?.sent) || 0;
      const skipped = Number(result?.skippedReminders) || 0;
      const already = Number(result?.alreadySent) || 0;
      ToasterService.showSuccess(
        sent
          ? `Sent to ${sent}. Skipped ${skipped} with reminders off. ${already} already sent today.`
          : `Nothing new to send. ${skipped} have reminders off. ${already} were already sent today.`
      );
    } catch {
      /* http shows the error */
    } finally {
      setBusy("");
    }
  }

  return (
    <PageShell
      kicker="Notifications"
      title="Care alerts"
      subtitle="People who are short on water or intake, over on carbs, protein, or fat, or whose weight is not moving. Sending uses the same in-app bell and phone push as the member app."
    >
      <div className="care-alerts__bar">
        <label>
          Day
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <button type="button" onClick={() => void load(date)} disabled={loading}>
          {loading ? "Loading" : "Show this day"}
        </button>
        <div className="care-alerts__channels" role="group" aria-label="How to deliver">
          {CHANNELS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={channel === item.id ? "is-on" : ""}
              onClick={() => setChannel(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p>
          {report?.pushConfigured
            ? "Phone push is configured."
            : "Phone push is not configured. In-app notices still save."}
          {report?.capped ? ` Showing the first ${report.scanned} profiles.` : ""}
        </p>
      </div>

      {(report?.sections || []).map((section) => {
        const selected = picked[section.id] || [];
        return (
          <section key={section.id} className="care-alerts__section">
            <header>
              <div>
                <h2>
                  {section.label} <span>{section.count}</span>
                </h2>
                <p>{section.hint}</p>
              </div>
              <div className="care-alerts__actions">
                <button
                  type="button"
                  disabled={!selected.length || busy === section.id}
                  onClick={() => void send(section, selected)}
                >
                  Send to selected ({selected.length})
                </button>
                <button
                  type="button"
                  className="is-primary"
                  disabled={!section.count || busy === section.id}
                  onClick={() => void send(section)}
                >
                  Send to this list
                </button>
              </div>
            </header>
            <blockquote>
              <strong>{section.title}</strong>
              <span>{section.body}</span>
              <small>Opens {section.link}</small>
            </blockquote>
            {section.people.length ? (
              <table>
                <thead>
                  <tr>
                    <th />
                    <th>Member</th>
                    <th>Today</th>
                    <th>Reminders</th>
                  </tr>
                </thead>
                <tbody>
                  {section.people.map((person) => (
                    <tr key={`${section.id}-${person.profileId}`}>
                      <td>
                        <input
                          type="checkbox"
                          checked={selected.includes(person.userId)}
                          onChange={() => toggle(section.id, person.userId)}
                          aria-label={`Select ${person.name}`}
                        />
                      </td>
                      <td>
                        <strong>{person.name}</strong>
                        <small>{person.email}</small>
                      </td>
                      <td>{person.detail}</td>
                      <td>{person.remindersOn ? "On" : "Off"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="care-alerts__empty">No one in this list for {report?.date}.</p>
            )}
          </section>
        );
      })}
    </PageShell>
  );
}
