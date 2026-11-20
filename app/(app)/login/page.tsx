import { isPrivacyPolicyEnabled } from "../../../lib/privacyPolicyEnabled";
import LoginPageClient from "./LoginPageClient";

export default function LoginPage() {
  return <LoginPageClient privacyEnabled={isPrivacyPolicyEnabled()} />;
}
