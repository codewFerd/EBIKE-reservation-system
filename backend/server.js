const crypto = require('crypto')
const bcrypt = require('bcryptjs')
const express = require('express')
const cors = require('cors')
const db = require('./db')

const app = express()
const PORT = Number(process.env.PORT || 5000)
const TOKEN_SECRET = process.env.AUTH_SECRET || 'change-this-development-secret'
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7
const VALID_STATUSES = new Set(['pending', 'confirmed', 'completed', 'cancelled'])

app.use(cors({ origin: true }))
app.use(express.json({ limit: '100kb' }))

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const sign = (value) => crypto.createHmac('sha256', TOKEN_SECRET).update(value).digest('base64url')
function createToken(user) {
  const payload = encode({ sub: Number(user.id), role: user.role, name: user.name, email: user.email, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS })
  return `${payload}.${sign(payload)}`
}
function readToken(token) {
  const [payload, signature] = String(token || '').split('.')
  if (!payload || !signature) return null
  const expected = sign(payload)
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!data.sub || data.exp < Math.floor(Date.now() / 1000)) return null
    return { id: Number(data.sub), role: data.role, name: data.name, email: data.email }
  } catch { return null }
}
function authRequired(req, res, next) {
  const user = readToken(req.headers.authorization?.replace(/^Bearer\s+/i, ''))
  if (!user) return res.status(401).json({ error: 'Authentication required.' })
  req.user = user
  next()
}
function adminRequired(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Administrator access required.' })
  next()
}
function cleanString(value, max = 255) { return String(value ?? '').trim().slice(0, max) }
function parseDateTime(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null
  const value = new Date(`${date}T${time}:00`)
  return Number.isNaN(value.getTime()) ? null : value
}
function sqlDateTime(value) {
  const pad = (n) => String(n).padStart(2, '0')
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`
}
function publicUser(row) { return { id: Number(row.id), name: row.fullname, email: row.email, role: row.role } }

app.get('/', (_req, res) => res.send('EBIKE Reservation System Backend is running!'))
app.get('/api/health', async (_req, res) => {
  try { await db.promise().query('SELECT 1'); res.json({ status: 'success', message: 'Backend and MySQL are connected!' }) }
  catch { res.status(503).json({ status: 'error', message: 'MySQL connection failed' }) }
})
app.get('/api/vehicles', async (_req, res) => {
  try { const [rows] = await db.promise().query('SELECT * FROM vehicles ORDER BY id'); res.json(rows) }
  catch (error) { console.error(error); res.status(500).json({ error: 'Failed to retrieve vehicles.' }) }
})

app.post('/api/auth/register', async (req, res) => {
  const name = cleanString(req.body.name, 100)
  const email = cleanString(req.body.email, 100).toLowerCase()
  const password = String(req.body.password || '')
  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return res.status(400).json({ error: 'Enter a valid name, email, and password of at least 8 characters.' })
  try {
    const [existing] = await db.promise().execute('SELECT id FROM users WHERE email = ?', [email])
    if (existing.length) return res.status(409).json({ error: 'An account with this email already exists.' })
    const hash = await bcrypt.hash(password, 12)
    const [result] = await db.promise().execute("INSERT INTO users (fullname, email, password, role) VALUES (?, ?, ?, 'customer')", [name, email, hash])
    const user = { id: result.insertId, name, email, role: 'customer' }
    res.status(201).json({ message: 'Account created successfully', user, token: createToken(user) })
  } catch (error) { console.error(error); res.status(500).json({ error: 'Failed to create account.' }) }
})
app.post('/api/auth/login', async (req, res) => {
  const email = cleanString(req.body.email, 100).toLowerCase()
  const password = String(req.body.password || '')
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' })
  try {
    const [rows] = await db.promise().execute('SELECT id, fullname, email, password, role FROM users WHERE email = ?', [email])
    const row = rows[0]
    if (!row || !(await bcrypt.compare(password, row.password))) return res.status(401).json({ error: 'Invalid email or password.' })
    const user = publicUser(row)
    res.json({ message: 'Login successful', user, token: createToken(user) })
  } catch (error) { console.error(error); res.status(500).json({ error: 'Login processing failed.' }) }
})
app.get('/api/auth/me', authRequired, async (req, res) => {
  try {
    const [rows] = await db.promise().execute('SELECT id, fullname, email, role FROM users WHERE id = ?', [req.user.id])
    if (!rows.length) return res.status(401).json({ error: 'Account no longer exists.' })
    res.json({ user: publicUser(rows[0]) })
  } catch { res.status(500).json({ error: 'Could not verify account.' }) }
})

app.post('/api/reservations', authRequired, async (req, res) => {
  const pickup = cleanString(req.body.pickupLocation || req.body.pickup)
  const destination = cleanString(req.body.destination)
  const date = cleanString(req.body.reservationDate || req.body.date, 10)
  const time = cleanString(req.body.reservationTime || req.body.time, 5)
  const vehicleId = Number(req.body.vehicleId)
  const passengers = Number(req.body.passengers || 1)
  const durationHours = Number(req.body.durationHours)
  const start = parseDateTime(date, time)
  if (!pickup || !destination || !start || !Number.isInteger(vehicleId) || vehicleId < 1 || !Number.isInteger(passengers) || passengers < 1 || !Number.isInteger(durationHours) || durationHours < 1 || durationHours > 12) return res.status(400).json({ error: 'Enter valid trip details, vehicle, passenger count, and duration.' })
  if (start < new Date()) return res.status(400).json({ error: 'Reservation time cannot be in the past.' })
  const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000)
  const connection = await db.promise().getConnection()
  try {
    await connection.beginTransaction()
    const [vehicles] = await connection.execute('SELECT id, vehicle_name, price_per_hour, status FROM vehicles WHERE id = ? FOR UPDATE', [vehicleId])
    const vehicle = vehicles[0]
    if (!vehicle) { await connection.rollback(); return res.status(404).json({ error: 'Selected vehicle was not found.' }) }
    if (vehicle.status !== 'available') { await connection.rollback(); return res.status(409).json({ error: 'Selected vehicle is not available.' }) }
    const [conflicts] = await connection.execute("SELECT id FROM reservations WHERE vehicle_id = ? AND status IN ('pending','confirmed') AND start_datetime < ? AND end_datetime > ? LIMIT 1", [vehicleId, sqlDateTime(end), sqlDateTime(start)])
    if (conflicts.length) { await connection.rollback(); return res.status(409).json({ error: 'That vehicle is already reserved for the selected time.' }) }
    const totalPrice = Number(vehicle.price_per_hour) * durationHours
    const [result] = await connection.execute("INSERT INTO reservations (user_id, vehicle_id, pickup_location, destination, passengers, start_datetime, end_datetime, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')", [req.user.id, vehicleId, pickup, destination, passengers, sqlDateTime(start), sqlDateTime(end), totalPrice])
    await connection.execute("INSERT INTO payments (reservation_id, amount, payment_method, payment_status) VALUES (?, ?, 'unpaid', 'pending')", [result.insertId, totalPrice])
    await connection.commit()
    res.status(201).json({ message: 'Reservation saved successfully.', bookingId: result.insertId, reservation: { id: result.insertId, userId: req.user.id, vehicleId, vehicleName: vehicle.vehicle_name, pickup, destination, passengers, startDatetime: sqlDateTime(start), endDatetime: sqlDateTime(end), durationHours, totalPrice, paymentStatus: 'pending', status: 'pending' } })
  } catch (error) { await connection.rollback(); console.error(error); res.status(500).json({ error: 'Failed to save reservation.' }) }
  finally { connection.release() }
})

const reservationQuery = "SELECT r.*, v.vehicle_name, u.fullname, u.email, p.amount AS payment_amount, p.payment_method, p.payment_status, p.payment_date FROM reservations r JOIN vehicles v ON v.id = r.vehicle_id JOIN users u ON u.id = r.user_id LEFT JOIN payments p ON p.reservation_id = r.id"
app.get('/api/reservations/user', authRequired, async (req, res) => {
  try { const [rows] = await db.promise().execute(`${reservationQuery} WHERE r.user_id = ? ORDER BY r.created_at DESC`, [req.user.id]); res.json(rows) }
  catch { res.status(500).json({ error: 'Failed to retrieve user reservations.' }) }
})
app.get('/api/reservations/user/:userId', authRequired, async (req, res) => {
  if (Number(req.params.userId) !== req.user.id) return res.status(403).json({ error: 'You may only access your own reservations.' })
  try { const [rows] = await db.promise().execute(`${reservationQuery} WHERE r.user_id = ? ORDER BY r.created_at DESC`, [req.user.id]); res.json(rows) }
  catch { res.status(500).json({ error: 'Failed to retrieve user reservations.' }) }
})
app.get('/api/admin/reservations', authRequired, adminRequired, async (_req, res) => {
  try { const [rows] = await db.promise().query(`${reservationQuery} ORDER BY r.created_at DESC`); res.json(rows) }
  catch { res.status(500).json({ error: 'Failed to retrieve reservations.' }) }
})
app.get('/api/admin/reports', authRequired, adminRequired, async (_req, res) => {
  try {
    const [summaryRows] = await db.promise().query("SELECT COUNT(r.id) AS totalReservations, SUM(r.status = 'confirmed') AS confirmedRides, SUM(r.status = 'completed') AS completedRides, SUM(r.status = 'cancelled') AS cancelledRides, COALESCE(SUM(CASE WHEN p.payment_status = 'paid' THEN p.amount ELSE 0 END), 0) AS paidRevenue, SUM(p.payment_status = 'pending') AS pendingPayments FROM reservations r LEFT JOIN payments p ON p.reservation_id = r.id")
    const [vehicleRows] = await db.promise().query("SELECT v.vehicle_name AS vehicleName, COUNT(r.id) AS bookings, COALESCE(SUM(CASE WHEN p.payment_status = 'paid' THEN p.amount ELSE 0 END), 0) AS paidRevenue FROM vehicles v LEFT JOIN reservations r ON r.vehicle_id = v.id LEFT JOIN payments p ON p.reservation_id = r.id GROUP BY v.id, v.vehicle_name ORDER BY bookings DESC, paidRevenue DESC")
    const summary = summaryRows[0] || {}
    res.json({ summary: { totalReservations: Number(summary.totalReservations || 0), confirmedRides: Number(summary.confirmedRides || 0), completedRides: Number(summary.completedRides || 0), cancelledRides: Number(summary.cancelledRides || 0), paidRevenue: Number(summary.paidRevenue || 0), pendingPayments: Number(summary.pendingPayments || 0) }, vehicles: vehicleRows.map((row) => ({ vehicleName: row.vehicleName, bookings: Number(row.bookings || 0), paidRevenue: Number(row.paidRevenue || 0) })) })
  } catch (error) { console.error(error); res.status(500).json({ error: 'Failed to generate reports.' }) }
})
// Preserve the legacy all-reservations route, but require an administrator now.
app.get('/api/reservations', authRequired, adminRequired, async (_req, res) => {
  try { const [rows] = await db.promise().query(`${reservationQuery} ORDER BY r.created_at DESC`); res.json(rows) }
  catch { res.status(500).json({ error: 'Failed to retrieve reservations.' }) }
})
app.patch('/api/admin/reservations/:id/status', authRequired, adminRequired, async (req, res) => {
  const status = cleanString(req.body.status, 20)
  if (!VALID_STATUSES.has(status)) return res.status(400).json({ error: 'Invalid reservation status.' })
  try { const [result] = await db.promise().execute('UPDATE reservations SET status = ? WHERE id = ?', [status, Number(req.params.id)]); if (!result.affectedRows) return res.status(404).json({ error: 'Reservation not found.' }); res.json({ message: 'Reservation status updated.', status }) }
  catch { res.status(500).json({ error: 'Failed to update reservation status.' }) }
})
app.patch('/api/admin/payments/:reservationId/status', authRequired, adminRequired, async (req, res) => {
  const paymentStatus = cleanString(req.body.paymentStatus, 20)
  if (!['pending', 'paid', 'failed'].includes(paymentStatus)) return res.status(400).json({ error: 'Invalid payment status.' })
  try {
    const [result] = await db.promise().execute('UPDATE payments SET payment_status = ?, payment_method = CASE WHEN ? = \'paid\' AND payment_method = \'unpaid\' THEN \'admin_recorded\' ELSE payment_method END WHERE reservation_id = ?', [paymentStatus, paymentStatus, Number(req.params.reservationId)])
    if (!result.affectedRows) return res.status(404).json({ error: 'Payment record not found.' })
    res.json({ message: 'Payment status updated.', paymentStatus })
  } catch { res.status(500).json({ error: 'Failed to update payment status.' }) }
})
app.delete('/api/admin/reservations/:id', authRequired, adminRequired, async (req, res) => {
  const reservationId = Number(req.params.id)
  if (!Number.isInteger(reservationId) || reservationId < 1) return res.status(400).json({ error: 'Invalid reservation ID.' })
  const connection = await db.promise().getConnection()
  try {
    await connection.beginTransaction()
    const [rows] = await connection.execute("SELECT id FROM reservations WHERE id = ? AND status = 'cancelled' FOR UPDATE", [reservationId])
    if (!rows.length) { await connection.rollback(); return res.status(404).json({ error: 'Only cancelled reservations can be removed.' }) }
    await connection.execute('DELETE FROM payments WHERE reservation_id = ?', [reservationId])
    await connection.execute('DELETE FROM reservations WHERE id = ?', [reservationId])
    await connection.commit()
    res.json({ message: 'Cancelled reservation and receipt removed.' })
  } catch (error) { await connection.rollback(); console.error(error); res.status(500).json({ error: 'Failed to remove cancelled reservation.' }) }
  finally { connection.release() }
})
app.delete('/api/reservations/:id', authRequired, async (req, res) => {
  try { const [result] = await db.promise().execute("UPDATE reservations SET status = 'cancelled' WHERE id = ? AND user_id = ? AND status IN ('pending','confirmed')", [Number(req.params.id), req.user.id]); if (!result.affectedRows) return res.status(404).json({ error: 'Reservation not found or cannot be cancelled.' }); res.json({ message: 'Reservation cancelled successfully.' }) }
  catch { res.status(500).json({ error: 'Failed to cancel reservation.' }) }
})

app.post('/api/admin/vehicles', authRequired, adminRequired, async (req, res) => {
  const name = cleanString(req.body.vehicle_name || req.body.name, 100); const type = cleanString(req.body.vehicle_type || req.body.type, 50); const price = Number(req.body.price_per_hour ?? req.body.rate); const status = cleanString(req.body.status || 'available', 20)
  if (!name || !type || !Number.isFinite(price) || price <= 0 || !['available', 'rented', 'maintenance'].includes(status)) return res.status(400).json({ error: 'Vehicle name, type, positive hourly price, and valid status are required.' })
  try { const [result] = await db.promise().execute('INSERT INTO vehicles (vehicle_name, vehicle_type, price_per_hour, status) VALUES (?, ?, ?, ?)', [name, type, price, status]); res.status(201).json({ id: result.insertId, vehicle_name: name, vehicle_type: type, price_per_hour: price, status }) }
  catch { res.status(500).json({ error: 'Failed to create vehicle.' }) }
})
app.put('/api/admin/vehicles/:id', authRequired, adminRequired, async (req, res) => {
  const name = cleanString(req.body.vehicle_name || req.body.name, 100); const type = cleanString(req.body.vehicle_type || req.body.type, 50); const price = Number(req.body.price_per_hour ?? req.body.rate); const status = cleanString(req.body.status, 20)
  if (!name || !type || !Number.isFinite(price) || price <= 0 || !['available', 'rented', 'maintenance'].includes(status)) return res.status(400).json({ error: 'Vehicle name, type, positive hourly price, and valid status are required.' })
  try { const [result] = await db.promise().execute('UPDATE vehicles SET vehicle_name = ?, vehicle_type = ?, price_per_hour = ?, status = ? WHERE id = ?', [name, type, price, status, Number(req.params.id)]); if (!result.affectedRows) return res.status(404).json({ error: 'Vehicle not found.' }); res.json({ message: 'Vehicle updated.' }) }
  catch { res.status(500).json({ error: 'Failed to update vehicle.' }) }
})
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }))

if (require.main === module) app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
module.exports = app
