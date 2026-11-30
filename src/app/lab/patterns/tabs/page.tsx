// /lab/patterns/tabs (Task R7a.4, R7a.5, decision R7a-b A): the tabs of S3 (History) and S4 (Consultations, Defense date).
// Keyboard: Tab enters the selected tab; arrows move and wrap; Home and End jump; Tab again enters the panel.
import { Tabs } from "@/components/patterns/tabs";
import { Demo, LabHeader, ThemeStack } from "../../_mock/panels";

export default function Page() {
  return (
    <>
      <LabHeader title="Tabs (R7a-b A)" round="R7a · UX-P-07a" states={["two tabs (S4)", "a count in a tab", "the second tab selected first (S3 History)"]} />
      <ThemeStack>
        <Demo title="S4: Consultations and Defense date">
          <div className="w-full max-w-[960px]">
            <Tabs
              label="Schedule (demo)"
              tabs={[
                { id: "c", label: "Consultations", panel: <p className="text-base text-foreground">The next booking, the open slots, my requests and the log.</p> },
                { id: "d", label: "Defense date", panel: <p className="text-base text-foreground">Locked until Gate 1b.</p> },
              ]}
            />
          </div>
        </Demo>
        <Demo title="S3: History selected, with a count on the first tab">
          <div className="w-full max-w-[960px]">
            <Tabs
              label="Documents (demo)"
              defaultTab="h"
              tabs={[
                { id: "m", label: "Documents", count: 5, panel: <p className="text-base text-foreground">The task list of the milestone.</p> },
                { id: "h", label: "History", panel: <p className="text-base text-foreground">Each upload, Verify and Return of a document.</p> },
              ]}
            />
          </div>
        </Demo>
      </ThemeStack>
    </>
  );
}
