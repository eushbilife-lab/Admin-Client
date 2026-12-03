import PageShell from "@core/templates/PageShell";
import MajorAllergy from "./MajorAllergy";

export default function Allergies() {
  return (
    <PageShell
      kicker="Safety"
      title="Allergies"
      subtitle="Allergies members can select on register and their profile."
    >
      <MajorAllergy />
    </PageShell>
  );
}
