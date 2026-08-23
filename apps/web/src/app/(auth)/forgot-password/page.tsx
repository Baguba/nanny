import type { Metadata } from "next";
import { ForgotPasswordForm } from "../verify-email/forms";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
