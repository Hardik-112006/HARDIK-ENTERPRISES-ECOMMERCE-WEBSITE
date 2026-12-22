/**
 * Finds an existing customer by phone or email and updates their activity,
 * or creates a new customer record when no match exists.
 * Never creates records for anonymous visitors lacking phone and email.
 */
export async function upsertCustomer(client, { name, businessName, phone, email, city }) {
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanEmail = email ? String(email).trim().toLowerCase() : null;
  const cleanDigits = cleanPhone.replace(/\D/g, '');

  if (!cleanPhone && !cleanEmail) {
    return null;
  }

  let existingId = null;

  if (cleanPhone) {
    const byPhone = await client.query(
      `SELECT id FROM customers
       WHERE phone = $1 OR ($2 <> '' AND REGEXP_REPLACE(phone, '[^0-9]', '', 'g') = $2)
       ORDER BY id ASC LIMIT 1`,
      [cleanPhone, cleanDigits]
    );
    if (byPhone.rows[0]?.id) {
      existingId = byPhone.rows[0].id;
    }
  }

  if (!existingId && cleanEmail) {
    const byEmail = await client.query(
      `SELECT id FROM customers WHERE LOWER(email) = $1 ORDER BY id ASC LIMIT 1`,
      [cleanEmail]
    );
    if (byEmail.rows[0]?.id) {
      existingId = byEmail.rows[0].id;
    }
  }

  if (existingId) {
    await client.query(
      `UPDATE customers
       SET name = COALESCE(NULLIF($1, ''), name),
           business_name = COALESCE($2, business_name),
           email = COALESCE($3, email),
           city = COALESCE($4, city),
           last_activity_at = NOW(),
           updated_at = NOW()
       WHERE id = $5`,
      [cleanName, businessName || null, cleanEmail, city || null, existingId]
    );
    return existingId;
  }

  const ins = await client.query(
    `INSERT INTO customers (name, business_name, phone, email, city, last_activity_at)
     VALUES ($1, $2, $3, $4, $5, NOW())
     RETURNING id`,
    [cleanName || 'Customer', businessName || null, cleanPhone || '', cleanEmail, city || null]
  );
  return ins.rows[0]?.id || null;
}
