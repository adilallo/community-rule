import messages from "../../../../../messages/en/index";
import { CreateFlowLockupCardStepShell } from "../../components/CreateFlowLockupCardStepShell";

/** Figma `26166-417703`, phone `26166-421834`. */
export default function ReviewTemplateLoading() {
  return (
    <CreateFlowLockupCardStepShell
      lockupTitle={messages.create.templateReview.loading}
    >
      {null}
    </CreateFlowLockupCardStepShell>
  );
}
