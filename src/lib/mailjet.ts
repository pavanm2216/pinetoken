const API_KEY = import.meta.env.VITE_RESEND_API_KEY as string;
const FROM_EMAIL = import.meta.env.VITE_FROM_EMAIL as string;
const FROM_NAME = import.meta.env.VITE_FROM_NAME as string;

export interface EmailPayload {
  to: { email: string; name: string };
  subject: string;
  htmlBody: string;
  textBody?: string;
}

export async function sendEmail(payload: EmailPayload): Promise<void> {
  const from = import.meta.env.DEV
    ? `${FROM_NAME} <onboarding@resend.dev>`
    : `${FROM_NAME} <${FROM_EMAIL}>`;

  const url = import.meta.env.DEV ? "/api/resend" : "https://api.resend.com/emails";

  const body = {
    from,
    to: [payload.to.email],
    subject: payload.subject,
    html: payload.htmlBody,
    text: payload.textBody ?? payload.subject,
  };

  console.log("[Resend] Sending to:", url);
  console.log("[Resend] API_KEY:", API_KEY ? API_KEY.slice(0, 8) + "..." : "MISSING");
  console.log("[Resend] From:", body.from, "→ To:", body.to);

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error("[Resend] Error:", res.status, err);
    throw new Error(`Resend error ${res.status}: ${err}`);
  }

  console.log("[Resend] Success:", res.status);
}

// ── Stage-based email templates ───────────────────────────────────────────────

export function buildStageEmail(
  candidateName: string,
  role: string,
  stage: string,
  extra?: { date?: string; time?: string; interviewer?: string; type?: string }
): { subject: string; htmlBody: string } | null {
  const greeting = `<p>Dear ${candidateName},</p>`;
  const sig = `<p>Best regards,<br/><strong>${FROM_NAME}</strong></p>`;

  switch (stage) {
    case "Screening":
      return {
        subject: `Application Received – ${role}`,
        htmlBody: `${greeting}<p>Thank you for applying for the <strong>${role}</strong> position. We have received your application and our team is currently reviewing it. We will be in touch shortly.</p>${sig}`,
      };

    case "Shortlisted":
      return {
        subject: `You've Been Shortlisted – ${role}`,
        htmlBody: `${greeting}<p>We are pleased to inform you that you have been <strong>shortlisted</strong> for the <strong>${role}</strong> role. Our HR team will contact you soon to discuss the next steps.</p>${sig}`,
      };

    case "Interview Scheduled":
      return {
        subject: `Interview Scheduled – ${role}`,
        htmlBody: `${greeting}<p>Your interview for the <strong>${role}</strong> position has been scheduled.</p>
          <ul>
            ${extra?.date ? `<li><strong>Date:</strong> ${extra.date}</li>` : ""}
            ${extra?.time ? `<li><strong>Time:</strong> ${extra.time}</li>` : ""}
            ${extra?.interviewer ? `<li><strong>Interviewer:</strong> ${extra.interviewer}</li>` : ""}
            ${extra?.type ? `<li><strong>Type:</strong> ${extra.type}</li>` : ""}
          </ul>
          <p>Please confirm your availability by replying to this email.</p>${sig}`,
      };

    case "Offer Extended":
      return {
        subject: `Job Offer – ${role}`,
        htmlBody: `${greeting}<p>Congratulations! We are delighted to extend an offer for the <strong>${role}</strong> position. Please expect a formal offer letter shortly. We look forward to welcoming you to the team.</p>${sig}`,
      };

    case "Hired":
      return {
        subject: `Welcome to the Team – ${role}`,
        htmlBody: `${greeting}<p>We are thrilled to confirm that you have officially joined us as <strong>${role}</strong>. Our onboarding team will reach out with further details. Welcome aboard!</p>${sig}`,
      };

    case "Rejected":
      return {
        subject: `Application Update – ${role}`,
        htmlBody: `${greeting}<p>Thank you for your interest in the <strong>${role}</strong> position and for the time you invested in our process. After careful consideration, we have decided to move forward with other candidates at this time. We encourage you to apply for future openings that match your profile.</p>${sig}`,
      };

    default:
      return null;
  }
}
