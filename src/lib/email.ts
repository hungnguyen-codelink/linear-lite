export function sendEmail(to: string, subject: string, body: string) {
  console.log(`\n[EMAIL] ─────────────────────────\nTo: ${to}\nSubject: ${subject}\n\n${body}\n──────────────────────────────────\n`);
}
