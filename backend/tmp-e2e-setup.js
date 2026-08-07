// Temporary helper for Phase 5 Section 6 manual E2E. Safe to delete after.
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const jwt = require('jsonwebtoken');

// --- load .env manually (no dotenv dependency assumed) ---
const envRaw = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
const env = {};
for (const line of envRaw.split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

const DATABASE_URL = env.DATABASE_URL;
const JWT_SECRET = env.JWT_SECRET;

function sign(account) {
  return jwt.sign({ sub: account.id, role: account.role }, JWT_SECRET, { expiresIn: '7d' });
}

(async () => {
  const client = new Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });
  await client.connect();

  // Show the booking landscape first.
  const counts = await client.query(
    `SELECT status, count(*)::int AS n FROM ops.bookings GROUP BY status ORDER BY n DESC`
  );
  console.log('=== booking status counts ===');
  console.table(counts.rows);

  // Find the best candidate booking: prefer matched, then en_route (both are checkin-able).
  const bookingRes = await client.query(
    `SELECT b.id AS booking_id, b.status, b.required_tier,
            b.caretaker_id, b.seeker_id,
            ct_acc.id  AS caretaker_account_id,  ct_acc.role AS caretaker_role,  ct_acc.phone_number AS caretaker_phone,
            sk_acc.id  AS seeker_account_id,     sk_acc.role AS seeker_role,     sk_acc.phone_number AS seeker_phone
     FROM ops.bookings b
     LEFT JOIN caretaker.caretakers ct   ON ct.id = b.caretaker_id
     LEFT JOIN identity.accounts    ct_acc ON ct_acc.id = ct.account_id
     LEFT JOIN care_seeker.seekers  sk   ON sk.id = b.seeker_id
     LEFT JOIN identity.accounts    sk_acc ON sk_acc.id = sk.account_id
     WHERE b.status IN ('matched','en_route')
       AND b.caretaker_id IS NOT NULL
     ORDER BY CASE b.status WHEN 'matched' THEN 0 ELSE 1 END, b.matched_at DESC NULLS LAST
     LIMIT 1`
  );

  if (bookingRes.rows.length === 0) {
    console.log('\nNo booking in matched/en_route status with a caretaker assigned.');
    console.log('You will need to create one and run it through dispatch first.');
    await client.end();
    return;
  }

  const r = bookingRes.rows[0];
  console.log('\n=== chosen booking ===');
  console.log('booking_id      :', r.booking_id);
  console.log('status          :', r.status);
  console.log('required_tier   :', r.required_tier);

  const caretakerJwt = sign({ id: r.caretaker_account_id, role: r.caretaker_role });
  const seekerJwt = r.seeker_account_id ? sign({ id: r.seeker_account_id, role: r.seeker_role }) : null;

  console.log('\n=== CARETAKER (assigned) ===');
  console.log('account_id :', r.caretaker_account_id, '| role:', r.caretaker_role, '| phone:', r.caretaker_phone);
  console.log('JWT:\n' + caretakerJwt);

  console.log('\n=== SEEKER (owner) ===');
  console.log('account_id :', r.seeker_account_id, '| role:', r.seeker_role, '| phone:', r.seeker_phone);
  console.log('JWT:\n' + (seekerJwt || '(no seeker account found)'));

  await client.end();
})().catch((e) => { console.error(e); process.exit(1); });
