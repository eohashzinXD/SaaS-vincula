import { WelcomeEmail } from "@/emails/welcome-email";
import { getResend } from "@/lib/email/resend";

type SendWelcomeEmailInput = {
  to: string;
  tenantName: string;
  responsibleName: string;
  loginUrl: string;
};

export async function sendWelcomeEmail(input: SendWelcomeEmailInput) {
  const resend = getResend();
  const from = process.env.EMAIL_FROM;

  if (!resend || !from) {
    return {
      skipped: true
    };
  }

  await resend.emails.send({
    from,
    to: input.to,
    subject: "Seu espaço na Víncula foi criado",
    react: WelcomeEmail({
      tenantName: input.tenantName,
      responsibleName: input.responsibleName,
      loginUrl: input.loginUrl
    })
  });

  return {
    skipped: false
  };
}
