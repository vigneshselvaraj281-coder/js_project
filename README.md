# CarePoint Clinic booking
**Do not enter real medical data.** Nonclinical student demo.

Run: open `index.html`. Test slots: `node test.js`. Deploy: drop the folder on Netlify or Vercel (no build step).

## Rules
- Slots come from consulting hours, clipped to clinic hours; spacing is duration plus buffer.
- Online booking needs 30 minutes' notice; walk-ins can take a running slot.
- Web Locks plus a fresh read before saving prevent double booking across tabs.
- Cancel and reschedule close a set number of hours before (default 2).
- Tokens count per doctor, per day, per AM/PM session.

## Privacy
Only booking details and the visit reason (plus a cancellation reason) are stored, unencrypted, in localStorage. Reception PIN 1234 is a mock, and phone lookup is not authentication. A real service needs a backend with authentication, consent, encryption and server-side slot checks.
