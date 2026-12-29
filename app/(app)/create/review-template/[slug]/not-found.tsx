import Alert from "../../../../components/modals/Alert";
import messages from "../../../../../messages/en/index";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";

/** No such template, or the database did not answer. */
export default function ReviewTemplateNotFound() {
  return (
    <CreateFlowStepShell>
      <Alert
        type="banner"
        status="danger"
        title={messages.create.templateReview.errors.loadFailed}
        hasBodyText={false}
        className="w-full"
      />
    </CreateFlowStepShell>
  );
}
