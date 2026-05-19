export function sendEmail(to: string, subject: string, body: string) {
  console.log(`
═══════════════════════════════════════
📧 EMAIL (mocked)
To: ${to}
Subject: ${subject}
───────────────────────────────────────
${body}
═══════════════════════════════════════
  `);
}