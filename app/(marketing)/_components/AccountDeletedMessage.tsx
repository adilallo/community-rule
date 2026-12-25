"use client";

import { useEffect, useState } from "react";
import Alert from "../../components/modals/Alert";
import { useTranslation } from "../../contexts/MessagesContext";
import { takeAccountDeletedMessage } from "../../../lib/accountDeletedMessage";

/** Home's message after Profile's Delete account. */
export function AccountDeletedMessage() {
  const t = useTranslation("pages.profile");
  const [open, setOpen] = useState(false);

  // Strict mode runs this twice, and the second run finds the message taken.
  useEffect(() => {
    if (takeAccountDeletedMessage()) setOpen(true);
  }, []);

  if (!open) return null;

  return (
    <div className="page-container z-10 tall:sticky tall:bottom-0">
      <Alert
        type="toast"
        status="positive"
        title={t("accountDeletedTitle")}
        description={t("accountDeletedDescription")}
        onClose={() => setOpen(false)}
        className="w-full"
      />
    </div>
  );
}
