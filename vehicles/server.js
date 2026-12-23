const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { createDatabase, postgresSchema } = require("./database");

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, "data");
const DATABASE_PATH = process.env.GIIRGIIR_DB_PATH ? path.resolve(process.env.GIIRGIIR_DB_PATH) : path.join(DATA_DIR, "giirgiir.sqlite");
const PORT = Number(process.env.PORT || 8765);
const MAX_JSON_BYTES = 30 * 1024 * 1024;
const MAX_LOGIN_JSON_BYTES = 16 * 1024;
const MAX_TRIP_FILE_BYTES = 10 * 1024 * 1024;
const MAX_VEHICLE_PHOTO_BYTES = 8 * 1024 * 1024;
const SESSION_COOKIE = "giirgiir_session";
const SESSION_LIFETIME_MS = 12 * 60 * 60 * 1000;
const PASSWORD_SCRYPT_OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const LOGIN_FAILURE_LIMIT = 5;
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000;
const TRIP_STATUSES = new Set(["Pending", "Assigned", "In progress", "Delivered", "Completed", "Cancelled"]);
const CARGO_TYPES = new Set(["relief", "cement", "stones", "gypsum", "sand", "food", "building", "general", "livestock", "other"]);
const VEHICLE_TYPES = new Set(["BULLING", "SHACMAN", "ACTROS", "HOWO", "Truck", "Van", "Bus", "Pickup", "Trailer", "Other"]);
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const DOCUMENT_TYPES = new Set(["application/pdf", ...IMAGE_TYPES]);
const loginFailures = new Map();
const STATIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/translations/en.js", ["translations/en.js", "text/javascript; charset=utf-8"]],
  ["/translations/so.js", ["translations/so.js", "text/javascript; charset=utf-8"]]
]);

const COUNTIES = [
  ["mombasa", "Mombasa", "Mombasa"],
  ["kwale", "Kwale", "Kwale"],
  ["kilifi", "Kilifi", "Kilifi"],
  ["tana-river", "Tana River", "Webiga Tana"],
  ["lamu", "Lamu", "Lamu"],
  ["taita-taveta", "Taita-Taveta", "Taita-Taveta"],
  ["garissa", "Garissa", "Garissa"],
  ["wajir", "Wajir", "Wajir"],
  ["mandera", "Mandera", "Mandera"],
  ["marsabit", "Marsabit", "Marsabit"],
  ["isiolo", "Isiolo", "Isiolo"],
  ["meru", "Meru", "Meru"],
  ["tharaka-nithi", "Tharaka-Nithi", "Tharaka-Nithi"],
  ["embu", "Embu", "Embu"],
  ["kitui", "Kitui", "Kitui"],
  ["machakos", "Machakos", "Machakos"],
  ["makueni", "Makueni", "Makueni"],
  ["nyandarua", "Nyandarua", "Nyandarua"],
  ["nyeri", "Nyeri", "Nyeri"],
  ["kirinyaga", "Kirinyaga", "Kirinyaga"],
  ["muranga", "Murang'a", "Murang'a"],
  ["kiambu", "Kiambu", "Kiambu"],
  ["turkana", "Turkana", "Turkana"],
  ["west-pokot", "West Pokot", "Galbeedka Pokot"],
  ["samburu", "Samburu", "Samburu"],
  ["trans-nzoia", "Trans Nzoia", "Trans Nzoia"],
  ["uasin-gishu", "Uasin Gishu", "Uasin Gishu"],
  ["elgeyo-marakwet", "Elgeyo-Marakwet", "Elgeyo-Marakwet"],
  ["nandi", "Nandi", "Nandi"],
  ["baringo", "Baringo", "Baringo"],
  ["laikipia", "Laikipia", "Laikipia"],
  ["nakuru", "Nakuru", "Nakuru"],
  ["narok", "Narok", "Narok"],
  ["kajiado", "Kajiado", "Kajiado"],
  ["kericho", "Kericho", "Kericho"],
  ["bomet", "Bomet", "Bomet"],
  ["kakamega", "Kakamega", "Kakamega"],
  ["vihiga", "Vihiga", "Vihiga"],
  ["bungoma", "Bungoma", "Bungoma"],
  ["busia", "Busia", "Busia"],
  ["siaya", "Siaya", "Siaya"],
  ["kisumu", "Kisumu", "Kisumu"],
  ["homa-bay", "Homa Bay", "Homa Bay"],
  ["migori", "Migori", "Migori"],
  ["kisii", "Kisii", "Kisii"],
  ["nyamira", "Nyamira", "Nyamira"],
  ["nairobi", "Nairobi", "Nairobi"]
];

const INITIAL_FLEET = [
  ["KCM-504R", "BULLING", "Ibrahim", "0716073567"],
  ["KAX-186V", "BULLING", "Issack", "0720455188"],
  ["KCK-137L", "BULLING", "Suufi", "0707290723"],
  ["KCK-843J", "BULLING", "Abdullahi", "0720024483"],
  ["KCK-133L", "BULLING", "SH. Ahmed", "0722619878"],
  ["KBT-791F", "BULLING", "Abdala", "0726376012"],
  ["KDX-247N", "SHACMAN", "Macho", "0116651852"],
  ["KCZ-196T", "ACTROS", "Axmey", "0728287213"],
  ["KBU-600F", "ACTROS", "Alikaranja", "0768734341"],
  ["KBN-024P", "ACTROS", "Abdirahman Gomey", "0719217625"],
  ["KDZ-229Z", "SHACMAN", "Colaad", "0717820670"],
  ["KDW-391G", "SHACMAN", "Mohamed SH. Hussein", null],
  ["KDQ-890L", "HOWO", "Issack Ganey", "0717417459"]
];

const GENERIC_RESOURCES = {
  fuel: {
    table: "fuel_records", order: "date DESC, created_at DESC",
    fields: [["date", "date", "date"], ["vehicleId", "vehicle_id", "id"], ["litres", "litres", "number"], ["cost", "cost", "number"], ["odometer", "odometer", "optionalNumber"], ["station", "station", "text"]]
  },
  income: {
    table: "income_records", order: "date DESC, created_at DESC",
    fields: [["date", "date", "date"], ["vehicleId", "vehicle_id", "id"], ["customer", "customer", "text"], ["tripId", "trip_id", "optionalId"], ["amount", "amount", "number"], ["method", "method", "text"]]
  },
  expenses: {
    table: "expenses", order: "date DESC, created_at DESC",
    fields: [["date", "date", "date"], ["vehicleId", "vehicle_id", "id"], ["category", "category", "text"], ["description", "description", "text"], ["amount", "amount", "number"], ["paidTo", "paid_to", "text"]]
  },
  maintenance: {
    table: "maintenance_records", order: "date DESC, created_at DESC",
    fields: [["date", "date", "date"], ["vehicleId", "vehicle_id", "id"], ["serviceType", "service_type", "text"], ["description", "description", "text"], ["cost", "cost", "number"], ["nextDue", "next_due", "optionalDate"]]
  },
  debts: {
    table: "debts", order: "created_at DESC",
    fields: [["customer", "customer", "text"], ["vehicleId", "vehicle_id", "id"], ["description", "description", "text"], ["amount", "amount", "number"], ["balance", "balance", "number"], ["dueDate", "due_date", "optionalDate"], ["status", "status", "text"]]
  },
  documents: {
    table: "vehicle_documents", order: "expiry_date ASC",
    fields: [["vehicleId", "vehicle_id", "id"], ["documentType", "document_type", "text"], ["reference", "reference", "text"], ["expiryDate", "expiry_date", "date"], ["status", "status", "text"]]
  },
  activity: {
    table: "activity_log", order: "date DESC, created_at DESC",
    fields: [["date", "date", "date"], ["activity", "activity", "text"], ["activityKey", "activity_key", "optionalText"], ["entityKey", "entity_key", "optionalText"], ["vehicleId", "vehicle_id", "optionalId"], ["details", "details", "text"], ["amount", "amount", "optionalNumber"]]
  }
};

class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function now() {
  return new Date().toISOString();
}

function localDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function makeId(prefix) {
  return `${prefix}_${crypto.randomUUID()}`;
}

function requiredText(value, field, max = 500) {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpError(400, "REQUIRED_FIELD", `${field} is required.`);
  }
  const normalized = value.trim();
  if (normalized.length > max) throw new HttpError(400, "FIELD_TOO_LONG", `${field} is too long.`);
  return normalized;
}

function optionalText(value, max = 2000) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new HttpError(400, "INVALID_FIELD", "Text fields must be strings.");
  if (value.length > max) throw new HttpError(400, "FIELD_TOO_LONG", "Text field is too long.");
  return value.trim();
}

function requiredDate(value, field) {
  const date = requiredText(value, field, 10);
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new HttpError(400, "INVALID_DATE", `${field} must be a valid date.`);
  }
  return date;
}

function optionalDate(value, field) {
  return value ? requiredDate(value, field) : null;
}

function requiredNumber(value, field, { allowZero = true } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || (!allowZero && number === 0)) {
    throw new HttpError(400, "INVALID_NUMBER", `${field} must be a non-negative number.`);
  }
  return number;
}

function optionalNumber(value, field) {
  if (value === "" || value === undefined || value === null) return null;
  return requiredNumber(value, field);
}

async function requireRecord(statement, id, type) {
  const record = await statement.get(id);
  if (!record) throw new HttpError(404, "NOT_FOUND", `${type} was not found.`);
  return record;
}

async function transaction(callback) {
  if (database.kind === "postgres") return database.transaction(callback);
  database.exec("BEGIN IMMEDIATE");
  try {
    const result = await callback();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

const database = createDatabase({ databaseUrl: process.env.DATABASE_URL, databasePath: DATABASE_PATH });

async function initializeDatabase() {
  let schema = fs.readFileSync(path.join(ROOT, "server", "schema.sql"), "utf8");
  if (database.kind === "postgres") {
    schema = postgresSchema(schema);
  }
  await database.exec(schema);
}

function hashPassword(password, salt = crypto.randomBytes(16)) {
  return {
    salt: salt.toString("hex"),
    hash: crypto.scryptSync(password, salt, 64, PASSWORD_SCRYPT_OPTIONS).toString("hex")
  };
}

const DUMMY_CREDENTIAL = hashPassword(crypto.randomBytes(32).toString("hex"));

function passwordMatches(password, saltHex, hashHex) {
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length, PASSWORD_SCRYPT_OPTIONS);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function checkedPassword(value) {
  if (typeof value !== "string" || value.length < 12 || value.length > 128) {
    throw new HttpError(400, "WEAK_PASSWORD", "Use a password between 12 and 128 characters.");
  }
  return value;
}

function checkedUsername(value) {
  const username = requiredText(value, "Username", 48).toLowerCase();
  if (!/^[a-z0-9][a-z0-9._-]{2,47}$/.test(username)) {
    throw new HttpError(400, "INVALID_USERNAME", "Use 3 to 48 letters, numbers, dots, underscores, or hyphens.");
  }
  return username;
}

async function ensureBootstrapOwner() {
  if (await database.prepare("SELECT 1 FROM auth_users LIMIT 1").get()) return;
  const password = process.env.GIIRGIIR_BOOTSTRAP_PASSWORD;
  if (!password) {
    throw new Error("No login account exists. Set GIIRGIIR_BOOTSTRAP_PASSWORD to a unique password of at least 12 characters.");
  }
  const username = checkedUsername(process.env.GIIRGIIR_BOOTSTRAP_USERNAME || "owner");
  const displayName = requiredText(process.env.GIIRGIIR_BOOTSTRAP_DISPLAY_NAME || "Adan Hussein Ali", "Owner name", 120);
  const checked = checkedPassword(password);
  const credential = hashPassword(checked);
  const timestamp = now();
  await database.prepare(`
    INSERT INTO auth_users (id, username, display_name, role, driver_id, password_salt, password_hash, created_at, updated_at)
    VALUES (?, ?, ?, 'owner', NULL, ?, ?, ?, ?)
  `).run(makeId("user"), username, displayName, credential.salt, credential.hash, timestamp, timestamp);
  console.log(`Created initial owner account "${username}".`);
}

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    driverId: row.driver_id || "",
    driverName: row.driver_name || "",
    active: Boolean(row.active)
  };
}

async function findSession(request) {
  const cookies = String(request.headers.cookie || "").split(";");
  const cookie = cookies.map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  const token = cookie?.slice(SESSION_COOKIE.length + 1);
  if (!token || !/^[A-Za-z0-9_-]{40,60}$/.test(token)) return null;
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const session = await database.prepare(`
    SELECT s.token_hash, s.csrf_token, u.*, d.name AS driver_name
    FROM auth_sessions s JOIN auth_users u ON u.id = s.user_id
    LEFT JOIN drivers d ON d.id = u.driver_id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `).get(tokenHash, now());
  if (!session || !session.active) {
    await database.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }
  return { tokenHash, csrfToken: session.csrf_token, user: publicUser(session) };
}

async function requireSession(request) {
  const session = await findSession(request);
  if (!session) throw new HttpError(401, "AUTH_REQUIRED", "Sign in to continue.");
  return session;
}

async function createSession(userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const csrfToken = crypto.randomBytes(32).toString("base64url");
  const timestamp = now();
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS).toISOString();
  await database.prepare("DELETE FROM auth_sessions WHERE expires_at <= ?").run(timestamp);
  await database.prepare("INSERT INTO auth_sessions (token_hash, user_id, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(crypto.createHash("sha256").update(token).digest("hex"), userId, csrfToken, expiresAt, timestamp);
  return { token, csrfToken, expiresAt };
}

function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(SESSION_LIFETIME_MS / 1000)}${secure}`);
}

function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`);
}

function sameSecret(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const leftBytes = Buffer.from(left);
  const rightBytes = Buffer.from(right);
  return leftBytes.length === rightBytes.length && crypto.timingSafeEqual(leftBytes, rightBytes);
}

function assertSameOrigin(request) {
  const origin = request.headers.origin;
  const host = request.headers.host;
  let originUrl;
  try {
    originUrl = new URL(origin);
  } catch {
    throw new HttpError(403, "ORIGIN_REJECTED", "This request origin is not allowed.");
  }
  const expectedProtocol = process.env.NODE_ENV === "production" ? "https:" : "http:";
  if (!host || originUrl.host.toLowerCase() !== host.toLowerCase() || originUrl.protocol !== expectedProtocol) {
    throw new HttpError(403, "ORIGIN_REJECTED", "This request origin is not allowed.");
  }
}

function assertCsrf(session, request) {
  if (!sameSecret(request.headers["x-csrf-token"], session.csrfToken)) {
    throw new HttpError(403, "CSRF_REJECTED", "Refresh your session and try again.");
  }
}

function loginIsLocked(username) {
  const attempt = loginFailures.get(username);
  if (!attempt) return false;
  if (attempt.lockedUntil > Date.now()) return true;
  if (attempt.lockedUntil) loginFailures.delete(username);
  return false;
}

function recordLoginFailure(username) {
  const attempt = loginFailures.get(username) || { failures: 0, lockedUntil: 0 };
  attempt.failures += 1;
  if (attempt.failures >= LOGIN_FAILURE_LIMIT) {
    attempt.failures = 0;
    attempt.lockedUntil = Date.now() + LOGIN_LOCKOUT_MS;
  }
  loginFailures.set(username, attempt);
  if (loginFailures.size > 10000) {
    for (const [key, value] of loginFailures) {
      if (!value.lockedUntil || value.lockedUntil <= Date.now()) loginFailures.delete(key);
    }
  }
}

async function normalizeNewUser(body) {
  const username = checkedUsername(body.username);
  const displayName = requiredText(body.displayName, "Display name", 120);
  const role = requiredText(body.role, "Role", 20);
  if (!["manager", "driver"].includes(role)) throw new HttpError(400, "INVALID_ROLE", "Choose manager or driver.");
  const driverId = role === "driver" ? requiredText(body.driverId, "Driver", 80) : null;
  if (driverId) {
    await requireRecord(database.prepare("SELECT id FROM drivers WHERE id = ?"), driverId, "Driver");
    if (await database.prepare("SELECT 1 FROM auth_users WHERE driver_id = ?").get(driverId)) {
      throw new HttpError(409, "DRIVER_ACCOUNT_EXISTS", "This driver already has a login account.");
    }
  }
  return { username, displayName, role, driverId, password: checkedPassword(body.password) };
}

async function listAuthUsers() {
  return (await database.prepare(`
    SELECT u.id, u.username, u.display_name, u.role, u.driver_id, u.active, d.name AS driver_name
    FROM auth_users u LEFT JOIN drivers d ON d.id = u.driver_id
    ORDER BY CASE u.role WHEN 'owner' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, LOWER(u.username)
  `).all()).map(publicUser);
}

async function createAuthUser(body) {
  const user = await normalizeNewUser(body);
  const credential = hashPassword(user.password);
  const timestamp = now();
  const id = makeId("user");
  try {
    await database.prepare(`
      INSERT INTO auth_users (id, username, display_name, role, driver_id, password_salt, password_hash, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, user.username, user.displayName, user.role, user.driverId, credential.salt, credential.hash, timestamp, timestamp);
  } catch (error) {
    if ((error.code === "ERR_SQLITE_ERROR" && /UNIQUE constraint failed: auth_users.username/i.test(error.message))
      || (error.code === "23505" && error.constraint === "auth_users_username_key")) {
      throw new HttpError(409, "USERNAME_EXISTS", "That username is already in use.");
    }
    throw error;
  }
  return (await listAuthUsers()).find((item) => item.id === id);
}

async function resetAuthPassword(id, password) {
  const user = await requireRecord(database.prepare("SELECT id FROM auth_users WHERE id = ?"), id, "Account");
  const credential = hashPassword(checkedPassword(password));
  await database.prepare("UPDATE auth_users SET password_salt = ?, password_hash = ?, updated_at = ? WHERE id = ?")
    .run(credential.salt, credential.hash, now(), user.id);
  await database.prepare("DELETE FROM auth_sessions WHERE user_id = ?").run(user.id);
}

async function seedCounties() {
  const statement = database.prepare("INSERT INTO counties (code, name_en, name_so) VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET name_en = excluded.name_en, name_so = excluded.name_so");
  for (const county of COUNTIES) await statement.run(...county);
}

function vehicleIdFor(registration) {
  return `vehicle_${registration.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
}

function driverIdFor(registration) {
  return `driver_${registration.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
}

async function setCurrentAssignment(vehicleId, driverId) {
  const currentVehicleAssignment = await database.prepare("SELECT id, driver_id FROM vehicle_assignments WHERE vehicle_id = ? AND ended_at IS NULL").get(vehicleId);
  if (currentVehicleAssignment?.driver_id === driverId) return;
  const timestamp = now();
  if (currentVehicleAssignment) {
    await database.prepare("UPDATE vehicle_assignments SET ended_at = ? WHERE id = ?").run(timestamp, currentVehicleAssignment.id);
  }
  if (!driverId) return;

  const currentDriverAssignment = await database.prepare("SELECT id FROM vehicle_assignments WHERE driver_id = ? AND ended_at IS NULL").get(driverId);
  if (currentDriverAssignment) {
    await database.prepare("UPDATE vehicle_assignments SET ended_at = ? WHERE id = ?").run(timestamp, currentDriverAssignment.id);
  }
  await database.prepare("INSERT INTO vehicle_assignments (id, vehicle_id, driver_id, started_at) VALUES (?, ?, ?, ?)").run(makeId("assignment"), vehicleId, driverId, timestamp);
}

async function seedFleet() {
  const insertDriver = database.prepare("INSERT INTO drivers (id, name, phone, status, created_at, updated_at) VALUES (?, ?, ?, 'Active', ?, ?) ON CONFLICT(id) DO NOTHING");
  const insertVehicle = database.prepare(`
    INSERT INTO vehicles (id, registration, vehicle_type, original_photo_requested, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(registration) DO NOTHING
  `);
  await transaction(async () => {
    for (const [registration, vehicleType, driverName, phone] of INITIAL_FLEET) {
      const timestamp = now();
      const driverId = driverIdFor(registration);
      await insertDriver.run(driverId, driverName, phone, timestamp, timestamp);
      const vehicleCreated = (await insertVehicle.run(vehicleIdFor(registration), registration, vehicleType, ["KDW-391G", "KDQ-890L"].includes(registration) ? 1 : 0, timestamp, timestamp)).changes > 0;
      const vehicle = await database.prepare("SELECT id FROM vehicles WHERE registration = ?").get(registration);
      if (vehicleCreated) await setCurrentAssignment(vehicle.id, driverId);
    }
  });
}

async function insertActivity(activityKey, entityKey, vehicleId = null, details = "", amount = null) {
  await database.prepare(`
    INSERT INTO activity_log (id, date, activity, activity_key, entity_key, vehicle_id, details, amount, created_at)
    VALUES (?, ?, '', ?, ?, ?, ?, ?, ?)
  `).run(makeId("activity"), localDate(), activityKey, entityKey, vehicleId || null, optionalText(details, 1000), amount, now());
}

function serializeVehicle(row) {
  return {
    id: row.id,
    registration: row.registration,
    vehicleType: row.vehicle_type,
    makeModel: row.make_model,
    year: row.year,
    driverId: row.driver_id || "",
    driverName: row.driver_name || "",
    driverPhone: row.driver_phone,
    status: row.status,
    originalPhotoRequested: Boolean(row.original_photo_requested),
    hasPhoto: Boolean(row.photo_id),
    photoUrl: row.photo_id ? `/api/vehicles/${encodeURIComponent(row.id)}/photo` : ""
  };
}

const VEHICLE_SELECT = `
  SELECT v.*, a.driver_id, d.name AS driver_name, d.phone AS driver_phone, p.id AS photo_id
  FROM vehicles v
  LEFT JOIN vehicle_assignments a ON a.vehicle_id = v.id AND a.ended_at IS NULL
  LEFT JOIN drivers d ON d.id = a.driver_id
  LEFT JOIN vehicle_photos p ON p.vehicle_id = v.id
`;

async function getVehicle(id) {
  const row = await database.prepare(`${VEHICLE_SELECT} WHERE v.id = ?`).get(id);
  return row ? serializeVehicle(row) : null;
}

async function listVehicles() {
  return (await database.prepare(`${VEHICLE_SELECT} ORDER BY v.registration`).all()).map(serializeVehicle);
}

const DRIVER_SELECT = `
  SELECT d.*, a.vehicle_id, v.registration AS vehicle_registration
  FROM drivers d
  LEFT JOIN vehicle_assignments a ON a.driver_id = d.id AND a.ended_at IS NULL
  LEFT JOIN vehicles v ON v.id = a.vehicle_id
`;

function serializeDriver(row) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    license: row.license,
    vehicleId: row.vehicle_id || "",
    vehicleRegistration: row.vehicle_registration || "",
    status: row.status
  };
}

async function getDriver(id) {
  const row = await database.prepare(`${DRIVER_SELECT} WHERE d.id = ?`).get(id);
  return row ? serializeDriver(row) : null;
}

async function listDrivers() {
  return (await database.prepare(`${DRIVER_SELECT} ORDER BY LOWER(d.name)`).all()).map(serializeDriver);
}

async function listCounties() {
  const counties = await database.prepare('SELECT code, name_en AS "nameEn", name_so AS "nameSo" FROM counties').all();
  const countyOrder = new Map(COUNTIES.map(([code], index) => [code, index]));
  return counties.sort((left, right) => countyOrder.get(left.code) - countyOrder.get(right.code));
}

async function county(code) {
  const result = await database.prepare('SELECT code, name_en AS "nameEn", name_so AS "nameSo" FROM counties WHERE code = ?').get(code);
  if (!result) throw new HttpError(400, "INVALID_COUNTY", "Select a valid county.");
  return result;
}

async function docsForTrip(tripId) {
  return (await database.prepare('SELECT id, original_name AS name, content_type AS "contentType", size, created_at AS "createdAt" FROM trip_documents WHERE trip_id = ? ORDER BY created_at').all(tripId)).map((doc) => ({
    ...doc,
    downloadUrl: `/api/trips/${encodeURIComponent(tripId)}/documents/${encodeURIComponent(doc.id)}`
  }));
}

const TRIP_SELECT = `
  SELECT t.*, pc.name_en AS pickup_county_name, pc.name_so AS pickup_county_name_so,
    dc.name_en AS destination_county_name, dc.name_so AS destination_county_name_so
  FROM trips t
  JOIN counties pc ON pc.code = t.pickup_county
  JOIN counties dc ON dc.code = t.destination_county
`;

async function serializeTrip(row) {
  const route = `${row.pickup_location}, ${row.pickup_county_name} → ${row.destination_location}, ${row.destination_county_name}`;
  const balance = Math.max(0, Number(row.transport_charge) - Number(row.amount_paid));
  const totalExpenses = Number(row.fuel_expenses) + Number(row.other_expenses);
  return {
    id: row.id,
    reference: row.reference,
    vehicleId: row.vehicle_id,
    registration: row.vehicle_registration,
    vehicleType: row.vehicle_type,
    driverId: row.driver_id,
    driverName: row.driver_name,
    driverPhone: row.driver_phone,
    pickupCounty: row.pickup_county,
    pickupCountyName: row.pickup_county_name,
    pickupCountyNameSo: row.pickup_county_name_so,
    pickupLocation: row.pickup_location,
    destinationCounty: row.destination_county,
    destinationCountyName: row.destination_county_name,
    destinationCountyNameSo: row.destination_county_name_so,
    destinationLocation: row.destination_location,
    departureDate: row.departure_date,
    date: row.departure_date,
    deliveryDate: row.delivery_date,
    distanceKm: Number(row.distance_km),
    distanceStatus: row.distance_status,
    distanceSource: row.distance_source,
    cargoType: row.cargo_type,
    cargoDescription: row.cargo_description,
    cargoQuantity: row.cargo_quantity,
    cargoUnit: row.cargo_unit,
    customer: row.customer,
    transportCharge: Number(row.transport_charge),
    income: Number(row.transport_charge),
    amountPaid: Number(row.amount_paid),
    balance,
    fuelExpenses: Number(row.fuel_expenses),
    otherExpenses: Number(row.other_expenses),
    totalExpenses,
    profit: Number(row.transport_charge) - totalExpenses,
    route,
    status: row.status,
    notes: row.notes,
    documents: await docsForTrip(row.id),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function getTrip(id) {
  const row = await database.prepare(`${TRIP_SELECT} WHERE t.id = ?`).get(id);
  return row ? serializeTrip(row) : null;
}

async function listTrips() {
  const rows = await database.prepare(`${TRIP_SELECT} ORDER BY t.departure_date DESC, t.created_at DESC`).all();
  return Promise.all(rows.map(serializeTrip));
}

async function serializeGeneric(resource, row) {
  const config = GENERIC_RESOURCES[resource];
  const result = { id: row.id };
  for (const [key, column] of config.fields.map(([apiKey, column]) => [apiKey, column])) {
    result[key] = row[column];
  }
  if (resource === "documents") result.documentType = row.document_type;
  if (resource === "activity") {
    result.activityKey = row.activity_key;
    result.entityKey = row.entity_key;
  }
  if (resource === "income" && result.tripId) {
    const linkedTrip = await database.prepare("SELECT reference FROM trips WHERE id = ?").get(result.tripId);
    result.tripReference = linkedTrip?.reference || "";
  }
  return result;
}

async function listGeneric(resource) {
  const config = GENERIC_RESOURCES[resource];
  if (!config) throw new HttpError(404, "NOT_FOUND", "Resource was not found.");
  const rows = await database.prepare(`SELECT * FROM ${config.table} ORDER BY ${config.order}`).all();
  return Promise.all(rows.map((row) => serializeGeneric(resource, row)));
}

function sanitizeDriverTrip(trip) {
  const safeTrip = { ...trip, documents: [], customer: "", notes: "" };
  for (const key of ["transportCharge", "income", "amountPaid", "balance", "fuelExpenses", "otherExpenses", "totalExpenses", "profit"]) {
    delete safeTrip[key];
  }
  return safeTrip;
}

async function bootstrapData(user) {
  const [vehicles, drivers, trips, counties] = await Promise.all([
    listVehicles(),
    listDrivers(),
    listTrips(),
    listCounties()
  ]);
  const data = { vehicles, drivers, trips, counties };
  const resources = Object.keys(GENERIC_RESOURCES);
  const records = user.role === "driver"
    ? resources.map(() => [])
    : await Promise.all(resources.map((resource) => listGeneric(resource)));
  resources.forEach((resource, index) => { data[resource] = records[index]; });
  data.settings = { routingConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY) };
  if (user.role === "driver") {
    const assignments = await database.prepare("SELECT vehicle_id FROM vehicle_assignments WHERE driver_id = ? AND ended_at IS NULL").all(user.driverId);
    const vehicleIds = new Set(assignments.map((row) => row.vehicle_id));
    data.vehicles = data.vehicles.filter((vehicle) => vehicleIds.has(vehicle.id));
    data.drivers = data.drivers.filter((driver) => driver.id === user.driverId);
    data.trips = data.trips.filter((trip) => trip.driverId === user.driverId).map(sanitizeDriverTrip);
  }
  return data;
}

function validatePhoto(photo) {
  if (!photo || typeof photo !== "object") return null;
  const name = requiredText(photo.name, "Photo filename", 240).replace(/^.*[\\/]/, "");
  const contentType = requiredText(photo.contentType, "Photo type", 100);
  if (!IMAGE_TYPES.has(contentType)) throw new HttpError(400, "INVALID_PHOTO_TYPE", "Use a JPEG, PNG, or WebP vehicle photo.");
  if (typeof photo.data !== "string" || !/^[A-Za-z0-9+/]*={0,2}$/.test(photo.data)) throw new HttpError(400, "INVALID_FILE", "The uploaded photo could not be read.");
  const contents = Buffer.from(photo.data, "base64");
  if (!contents.length || contents.length > MAX_VEHICLE_PHOTO_BYTES) throw new HttpError(413, "PHOTO_TOO_LARGE", "Vehicle photos must be smaller than 8 MB.");
  return { name, contentType, contents };
}

async function saveVehiclePhoto(vehicleId, photo) {
  const file = validatePhoto(photo);
  if (!file) return;
  const existing = await database.prepare("SELECT id FROM vehicle_photos WHERE vehicle_id = ?").get(vehicleId);
  if (existing) throw new HttpError(409, "PHOTO_ALREADY_EXISTS", "An uploaded vehicle photo is protected from replacement.");
  await database.prepare(`
    INSERT INTO vehicle_photos (id, vehicle_id, original_name, content_type, size, contents, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(makeId("photo"), vehicleId, file.name, file.contentType, file.contents.length, file.contents, now());
}

async function normalizeVehicle(body) {
  const registration = requiredText(body.registration, "Registration", 20).toUpperCase();
  const vehicleType = requiredText(body.vehicleType, "Vehicle type", 50);
  if (!VEHICLE_TYPES.has(vehicleType)) throw new HttpError(400, "INVALID_VEHICLE_TYPE", "Select a supported vehicle type.");
  const year = optionalNumber(body.year, "Year");
  if (year !== null && (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear() + 1)) {
    throw new HttpError(400, "INVALID_YEAR", "Enter a valid vehicle year.");
  }
  const status = body.status || "Active";
  if (!["Active", "In service", "Idle"].includes(status)) throw new HttpError(400, "INVALID_STATUS", "Select a valid vehicle status.");
  const driverId = body.driverId ? requiredText(body.driverId, "Driver", 80) : null;
  if (driverId) await requireRecord(database.prepare("SELECT id FROM drivers WHERE id = ?"), driverId, "Driver");
  return {
    registration,
    vehicleType,
    makeModel: optionalText(body.makeModel, 120),
    year,
    status,
    driverId
  };
}

async function saveVehicle(body, id = null) {
  const vehicle = await normalizeVehicle(body);
  const existing = id ? await requireRecord(database.prepare("SELECT id FROM vehicles WHERE id = ?"), id, "Vehicle") : null;
  const duplicate = await database.prepare("SELECT id FROM vehicles WHERE registration = ? AND id != ?").get(vehicle.registration, id || "");
  if (duplicate) throw new HttpError(409, "DUPLICATE_REGISTRATION", "A vehicle with this registration already exists.");
  const vehicleId = id || makeId("vehicle");
  await transaction(async () => {
    if (existing) {
      await database.prepare(`
        UPDATE vehicles SET registration = ?, vehicle_type = ?, make_model = ?, year = ?, status = ?, updated_at = ?
        WHERE id = ?
      `).run(vehicle.registration, vehicle.vehicleType, vehicle.makeModel, vehicle.year, vehicle.status, now(), vehicleId);
    } else {
      await database.prepare(`
        INSERT INTO vehicles (id, registration, vehicle_type, make_model, year, status, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(vehicleId, vehicle.registration, vehicle.vehicleType, vehicle.makeModel, vehicle.year, vehicle.status, now(), now());
    }
    await setCurrentAssignment(vehicleId, vehicle.driverId);
    await saveVehiclePhoto(vehicleId, body.photo);
    await insertActivity(existing ? "activity.updated" : "activity.added", "section.vehicles.singular", vehicleId, vehicle.registration);
  });
  return getVehicle(vehicleId);
}

async function normalizeDriver(body) {
  const name = requiredText(body.name, "Driver name", 120);
  const phone = body.phone === "" || body.phone === undefined || body.phone === null ? null : requiredText(body.phone, "Phone number", 40);
  const license = optionalText(body.license, 80);
  const status = body.status || "Active";
  if (!["Active", "On leave", "Inactive"].includes(status)) throw new HttpError(400, "INVALID_STATUS", "Select a valid driver status.");
  const vehicleId = body.vehicleId ? requiredText(body.vehicleId, "Vehicle", 80) : null;
  if (vehicleId) await requireRecord(database.prepare("SELECT id FROM vehicles WHERE id = ?"), vehicleId, "Vehicle");
  return { name, phone, license, status, vehicleId };
}

async function saveDriver(body, id = null) {
  const driver = await normalizeDriver(body);
  const existing = id ? await requireRecord(database.prepare("SELECT id FROM drivers WHERE id = ?"), id, "Driver") : null;
  const driverId = id || makeId("driver");
  await transaction(async () => {
    if (existing) {
      await database.prepare("UPDATE drivers SET name = ?, phone = ?, license = ?, status = ?, updated_at = ? WHERE id = ?")
        .run(driver.name, driver.phone, driver.license, driver.status, now(), driverId);
    } else {
      await database.prepare("INSERT INTO drivers (id, name, phone, license, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(driverId, driver.name, driver.phone, driver.license, driver.status, now(), now());
    }
    if (driver.vehicleId) await setCurrentAssignment(driver.vehicleId, driverId);
    else {
      const current = await database.prepare("SELECT vehicle_id FROM vehicle_assignments WHERE driver_id = ? AND ended_at IS NULL").get(driverId);
      if (current) await setCurrentAssignment(current.vehicle_id, null);
    }
    await insertActivity(existing ? "activity.updated" : "activity.added", "section.drivers.singular", driver.vehicleId, driver.name);
  });
  return getDriver(driverId);
}

async function nextTripReference() {
  const year = new Date().getFullYear();
  const result = await database.prepare(`
    INSERT INTO trip_counters (year, last_value) VALUES (?, 1)
    ON CONFLICT(year) DO UPDATE SET last_value = last_value + 1
    RETURNING last_value
  `).get(year);
  return `GTR-${year}-${String(result.last_value).padStart(5, "0")}`;
}

async function normalizeTrip(body, existing = null) {
  const vehicleId = requiredText(body.vehicleId, "Vehicle", 80);
  const driverId = requiredText(body.driverId, "Driver", 80);
  const vehicle = await requireRecord(database.prepare("SELECT * FROM vehicles WHERE id = ?"), vehicleId, "Vehicle");
  const driver = await requireRecord(database.prepare("SELECT * FROM drivers WHERE id = ?"), driverId, "Driver");
  if (!existing || existing.vehicle_id !== vehicleId || existing.driver_id !== driverId) {
    const assignment = await database.prepare("SELECT driver_id FROM vehicle_assignments WHERE vehicle_id = ? AND ended_at IS NULL").get(vehicleId);
    if (!assignment || assignment.driver_id !== driverId) {
      throw new HttpError(409, "DRIVER_ASSIGNMENT_MISMATCH", "Assign this driver to the selected vehicle before creating the trip.");
    }
  }
  const pickupCounty = requiredText(body.pickupCounty, "Pickup county", 80);
  const destinationCounty = requiredText(body.destinationCounty, "Destination county", 80);
  await county(pickupCounty);
  await county(destinationCounty);
  const distanceStatus = body.distanceStatus || "manual";
  if (!["manual", "estimated", "verified"].includes(distanceStatus)) throw new HttpError(400, "INVALID_DISTANCE_STATUS", "Select a valid distance status.");
  const cargoType = requiredText(body.cargoType, "Cargo type", 60);
  if (!CARGO_TYPES.has(cargoType)) throw new HttpError(400, "INVALID_CARGO_TYPE", "Select a supported cargo type.");
  const status = body.status || "Pending";
  if (!TRIP_STATUSES.has(status)) throw new HttpError(400, "INVALID_TRIP_STATUS", "Select a valid trip status.");
  const transportCharge = requiredNumber(body.transportCharge ?? 0, "Transport charge");
  const amountPaid = requiredNumber(body.amountPaid ?? 0, "Amount paid");
  if (amountPaid > transportCharge) throw new HttpError(400, "PAID_EXCEEDS_CHARGE", "Amount paid cannot exceed the transport charge.");
  return {
    vehicle,
    vehicleId,
    vehicleRegistration: vehicle.registration,
    vehicleType: vehicle.vehicle_type,
    driver,
    driverId,
    driverName: driver.name,
    driverPhone: driver.phone,
    pickupCounty,
    pickupLocation: requiredText(body.pickupLocation, "Pickup location", 240),
    destinationCounty,
    destinationLocation: requiredText(body.destinationLocation, "Destination location", 240),
    departureDate: requiredDate(body.departureDate, "Departure date"),
    deliveryDate: optionalDate(body.deliveryDate, "Delivery date"),
    distanceKm: requiredNumber(body.distanceKm ?? 0, "Road distance"),
    distanceStatus,
    distanceSource: distanceStatus === "verified" ? (body.distanceSource || "manager_verified") : distanceStatus === "estimated" ? "manager_estimate" : "manual",
    cargoType,
    cargoDescription: optionalText(body.cargoDescription, 1200),
    cargoQuantity: optionalNumber(body.cargoQuantity, "Cargo quantity"),
    cargoUnit: optionalText(body.cargoUnit, 30),
    customer: optionalText(body.customer, 180),
    transportCharge,
    amountPaid,
    fuelExpenses: requiredNumber(body.fuelExpenses ?? 0, "Fuel expenses"),
    otherExpenses: requiredNumber(body.otherExpenses ?? 0, "Other trip expenses"),
    status,
    notes: optionalText(body.notes, 4000)
  };
}

function validateTripFiles(files) {
  if (files === undefined) return [];
  if (!Array.isArray(files) || files.length > 2) throw new HttpError(400, "INVALID_FILES", "Upload up to two trip documents at a time.");
  return files.map((file) => {
    const name = requiredText(file.name, "Document filename", 240).replace(/^.*[\\/]/, "");
    const contentType = requiredText(file.contentType, "Document type", 100);
    if (!DOCUMENT_TYPES.has(contentType)) throw new HttpError(400, "INVALID_DOCUMENT_TYPE", "Trip documents must be PDF, JPEG, PNG, or WebP files.");
    if (typeof file.data !== "string" || !/^[A-Za-z0-9+/]*={0,2}$/.test(file.data)) throw new HttpError(400, "INVALID_FILE", "A trip document could not be read.");
    const contents = Buffer.from(file.data, "base64");
    if (!contents.length || contents.length > MAX_TRIP_FILE_BYTES) throw new HttpError(413, "DOCUMENT_TOO_LARGE", "Each trip document must be smaller than 10 MB.");
    return { name, contentType, contents };
  });
}

async function saveTrip(body, id = null) {
  const previous = id ? await requireRecord(database.prepare("SELECT * FROM trips WHERE id = ?"), id, "Trip") : null;
  const trip = await normalizeTrip(body, previous);
  const files = validateTripFiles(body.documents);
  const tripId = id || makeId("trip");
  await transaction(async () => {
    if (previous) {
      await database.prepare(`
        UPDATE trips SET vehicle_id = ?, vehicle_registration = ?, vehicle_type = ?, driver_id = ?, driver_name = ?, driver_phone = ?,
          pickup_county = ?, pickup_location = ?, destination_county = ?, destination_location = ?, departure_date = ?, delivery_date = ?,
          distance_km = ?, distance_status = ?, distance_source = ?, cargo_type = ?, cargo_description = ?, cargo_quantity = ?,
          cargo_unit = ?, customer = ?, transport_charge = ?, amount_paid = ?, fuel_expenses = ?, other_expenses = ?,
          status = ?, notes = ?, updated_at = ? WHERE id = ?
      `).run(
        trip.vehicleId, trip.vehicleRegistration, trip.vehicleType, trip.driverId, trip.driverName, trip.driverPhone,
        trip.pickupCounty, trip.pickupLocation, trip.destinationCounty, trip.destinationLocation, trip.departureDate, trip.deliveryDate,
        trip.distanceKm, trip.distanceStatus, trip.distanceSource, trip.cargoType, trip.cargoDescription, trip.cargoQuantity,
        trip.cargoUnit, trip.customer, trip.transportCharge, trip.amountPaid, trip.fuelExpenses, trip.otherExpenses,
        trip.status, trip.notes, now(), tripId
      );
    } else {
      await database.prepare(`
        INSERT INTO trips (id, reference, vehicle_id, vehicle_registration, vehicle_type, driver_id, driver_name, driver_phone,
          pickup_county, pickup_location, destination_county, destination_location, departure_date, delivery_date,
          distance_km, distance_status, distance_source, cargo_type, cargo_description, cargo_quantity, cargo_unit, customer,
          transport_charge, amount_paid, fuel_expenses, other_expenses, status, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        tripId, await nextTripReference(), trip.vehicleId, trip.vehicleRegistration, trip.vehicleType, trip.driverId, trip.driverName, trip.driverPhone,
        trip.pickupCounty, trip.pickupLocation, trip.destinationCounty, trip.destinationLocation, trip.departureDate, trip.deliveryDate,
        trip.distanceKm, trip.distanceStatus, trip.distanceSource, trip.cargoType, trip.cargoDescription, trip.cargoQuantity,
        trip.cargoUnit, trip.customer, trip.transportCharge, trip.amountPaid, trip.fuelExpenses, trip.otherExpenses,
        trip.status, trip.notes, now(), now()
      );
    }
    const insertDocument = database.prepare("INSERT INTO trip_documents (id, trip_id, original_name, content_type, size, contents, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
    for (const file of files) await insertDocument.run(makeId("document"), tripId, file.name, file.contentType, file.contents.length, file.contents, now());
    await insertActivity(previous ? "activity.updated" : "activity.added", "section.trips.singular", trip.vehicleId, previous?.reference || "");
  });
  return getTrip(tripId);
}

async function serializeGenericInput(resource, body, existing = null) {
  const config = GENERIC_RESOURCES[resource];
  if (!config) throw new HttpError(404, "NOT_FOUND", "Resource was not found.");
  const values = {};
  for (const [apiKey, column, type] of config.fields) {
    const raw = body[apiKey] ?? (existing ? existing[column] : undefined);
    if (type === "date") values[column] = requiredDate(raw, apiKey);
    else if (type === "optionalDate") values[column] = optionalDate(raw, apiKey);
    else if (type === "number") values[column] = requiredNumber(raw, apiKey);
    else if (type === "optionalNumber") values[column] = optionalNumber(raw, apiKey);
    else if (type === "id") values[column] = requiredText(raw, apiKey, 100);
    else if (type === "optionalId") values[column] = raw ? requiredText(raw, apiKey, 100) : null;
    else if (type === "optionalText") values[column] = raw ? optionalText(raw, 200) : null;
    else values[column] = optionalText(raw, 1200);
  }
  if (values.vehicle_id) await requireRecord(database.prepare("SELECT id FROM vehicles WHERE id = ?"), values.vehicle_id, "Vehicle");
  if (values.trip_id) await requireRecord(database.prepare("SELECT id FROM trips WHERE id = ?"), values.trip_id, "Trip");
  if (resource === "debts" && values.balance > values.amount) throw new HttpError(400, "DEBT_BALANCE_EXCEEDS_AMOUNT", "Balance due cannot exceed the original amount.");
  return values;
}

async function saveGeneric(resource, body, id = null) {
  const config = GENERIC_RESOURCES[resource];
  if (!config) throw new HttpError(404, "NOT_FOUND", "Resource was not found.");
  const previous = id ? await requireRecord(database.prepare(`SELECT * FROM ${config.table} WHERE id = ?`), id, resource) : null;
  const values = await serializeGenericInput(resource, body, previous);
  const recordId = id || makeId(resource);
  await transaction(async () => {
    if (previous) {
      const columns = Object.keys(values);
      const set = columns.map((column) => `${column} = ?`).join(", ");
      await database.prepare(`UPDATE ${config.table} SET ${set} WHERE id = ?`).run(...columns.map((column) => values[column]), recordId);
    } else {
      const columns = ["id", ...Object.keys(values), "created_at"];
      const placeholders = columns.map(() => "?").join(", ");
      await database.prepare(`INSERT INTO ${config.table} (${columns.join(", ")}) VALUES (${placeholders})`)
        .run(recordId, ...Object.values(values), now());
    }
    if (resource !== "activity") await insertActivity(previous ? "activity.updated" : "activity.added", `section.${resource}.singular`, values.vehicle_id, values.description || values.customer || "");
  });
  return serializeGeneric(resource, await database.prepare(`SELECT * FROM ${config.table} WHERE id = ?`).get(recordId));
}

async function deleteResource(resource, id) {
  if (resource === "vehicles" || resource === "drivers" || resource === "trips") {
    const statement = resource === "vehicles" ? database.prepare("SELECT * FROM vehicles WHERE id = ?")
      : resource === "drivers" ? database.prepare("SELECT * FROM drivers WHERE id = ?")
        : database.prepare("SELECT * FROM trips WHERE id = ?");
    const record = await requireRecord(statement, id, resource);
    const label = record.registration || record.name || record.reference;
    await transaction(async () => {
      const table = resource === "vehicles" ? "vehicles" : resource === "drivers" ? "drivers" : "trips";
      await database.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
      await insertActivity("activity.deleted", `section.${resource}.singular`, resource === "vehicles" ? null : record.vehicle_id || null, label);
    });
    return;
  }
  const config = GENERIC_RESOURCES[resource];
  if (!config) throw new HttpError(404, "NOT_FOUND", "Resource was not found.");
  const record = await requireRecord(database.prepare(`SELECT * FROM ${config.table} WHERE id = ?`), id, resource);
  await database.prepare(`DELETE FROM ${config.table} WHERE id = ?`).run(id);
  if (resource !== "activity") await insertActivity("activity.deleted", `section.${resource}.singular`, record.vehicle_id, record.description || record.customer || "");
}

async function reportTrips(search) {
  const filters = [];
  const parameters = [];
  const filterMap = [
    ["vehicleId", "t.vehicle_id"],
    ["driverId", "t.driver_id"],
    ["pickupCounty", "t.pickup_county"],
    ["destinationCounty", "t.destination_county"],
    ["cargoType", "t.cargo_type"],
    ["status", "t.status"]
  ];
  for (const [queryKey, column] of filterMap) {
    const value = search.get(queryKey);
    if (value) {
      filters.push(`${column} = ?`);
      parameters.push(value);
    }
  }
  const from = search.get("from");
  const to = search.get("to");
  if (from) {
    filters.push("t.departure_date >= ?");
    parameters.push(requiredDate(from, "Start date"));
  }
  if (to) {
    filters.push("t.departure_date <= ?");
    parameters.push(requiredDate(to, "End date"));
  }
  const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const rows = await database.prepare(`${TRIP_SELECT} ${where} ORDER BY t.departure_date DESC, t.created_at DESC`).all(...parameters);
  const trips = await Promise.all(rows.map(serializeTrip));
  return {
    metrics: {
      tripCount: trips.length,
      totalKilometres: trips.reduce((sum, trip) => sum + trip.distanceKm, 0),
      totalRevenue: trips.reduce((sum, trip) => sum + trip.transportCharge, 0),
      totalExpenses: trips.reduce((sum, trip) => sum + trip.totalExpenses, 0),
      outstandingBalance: trips.reduce((sum, trip) => sum + trip.balance, 0)
    },
    trips
  };
}

async function vehicleHistory(id) {
  const vehicle = await getVehicle(id);
  if (!vehicle) throw new HttpError(404, "NOT_FOUND", "Vehicle was not found.");
  const assignments = (await database.prepare(`
    SELECT a.started_at, a.ended_at, d.id AS driver_id, d.name, d.phone
    FROM vehicle_assignments a JOIN drivers d ON d.id = a.driver_id
    WHERE a.vehicle_id = ? ORDER BY a.started_at DESC
  `).all(id)).map((row) => ({ driverId: row.driver_id, driverName: row.name, driverPhone: row.phone, startedAt: row.started_at, endedAt: row.ended_at }));
  const trips = (await listTrips()).filter((trip) => trip.vehicleId === id);
  return { vehicle, currentDriver: assignments.find((item) => !item.endedAt) || null, assignments, trips };
}

async function driverHistory(id) {
  const driver = await getDriver(id);
  if (!driver) throw new HttpError(404, "NOT_FOUND", "Driver was not found.");
  const assignments = (await database.prepare(`
    SELECT a.started_at, a.ended_at, v.id AS vehicle_id, v.registration, v.vehicle_type
    FROM vehicle_assignments a JOIN vehicles v ON v.id = a.vehicle_id
    WHERE a.driver_id = ? ORDER BY a.started_at DESC
  `).all(id)).map((row) => ({ vehicleId: row.vehicle_id, registration: row.registration, vehicleType: row.vehicle_type, startedAt: row.started_at, endedAt: row.ended_at }));
  const trips = (await listTrips()).filter((trip) => trip.driverId === id);
  const countyCodes = new Set(trips.flatMap((trip) => [trip.pickupCounty, trip.destinationCounty]));
  const countiesTravelled = (await listCounties()).filter((item) => countyCodes.has(item.code));
  const allowances = await database.prepare("SELECT id, date, amount, notes FROM driver_allowances WHERE driver_id = ? ORDER BY date DESC").all(id);
  return {
    driver,
    currentVehicle: assignments.find((item) => !item.endedAt) || null,
    assignments,
    trips,
    countiesTravelled,
    totalKilometres: trips.reduce((sum, trip) => sum + trip.distanceKm, 0),
    allowances
  };
}

function decodeFileParam(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    throw new HttpError(400, "INVALID_PATH", "Invalid request path.");
  }
}

async function readJson(request, maxBytes = MAX_JSON_BYTES) {
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > maxBytes) throw new HttpError(413, "REQUEST_TOO_LARGE", "Request body is too large.");
    chunks.push(chunk);
  }
  if (!length) return {};
  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "INVALID_JSON", "Request body must be a JSON object.");
  }
  return body;
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer"
  });
  response.end(JSON.stringify(payload));
}

function contentDisposition(filename) {
  const safeName = filename.replace(/[\r\n"]/g, "_");
  return `inline; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

function sendDownload(response, record) {
  if (!record) throw new HttpError(404, "FILE_NOT_FOUND", "File was not found.");
  response.writeHead(200, {
    "Content-Type": record.content_type,
    "Content-Length": record.contents.length,
    "Content-Disposition": contentDisposition(record.original_name),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "private, no-store"
  });
  response.end(record.contents);
}

async function calculateRoadDistance(body) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) throw new HttpError(503, "ROUTING_NOT_CONFIGURED", "Automatic road routing is not configured; enter the distance manually.");
  const originCounty = await county(requiredText(body.pickupCounty, "Pickup county", 80));
  const destinationCounty = await county(requiredText(body.destinationCounty, "Destination county", 80));
  const origin = `${requiredText(body.pickupLocation, "Pickup location", 240)}, ${originCounty.nameEn}, Kenya`;
  const destination = `${requiredText(body.destinationLocation, "Destination location", 240)}, ${destinationCounty.nameEn}, Kenya`;
  let response;
  try {
    response = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.distanceMeters,routes.polyline.encodedPolyline"
      },
      body: JSON.stringify({
        origin: { address: origin },
        destination: { address: destination },
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_UNAWARE"
      }),
      signal: AbortSignal.timeout(15000)
    });
  } catch (error) {
    console.error("Road routing provider request failed.", error);
    throw new HttpError(502, "ROUTING_PROVIDER_ERROR", "Road distance could not be calculated. Enter it manually.");
  }
  if (!response.ok) {
    console.error("Road routing provider returned an error.", response.status);
    throw new HttpError(502, "ROUTING_PROVIDER_ERROR", "Road distance could not be calculated. Enter it manually.");
  }
  const payload = await response.json();
  const route = payload.routes?.[0];
  if (!route || !Number.isFinite(route.distanceMeters)) throw new HttpError(502, "ROUTE_NOT_FOUND", "No road route was found for these locations.");
  return {
    distanceKm: Math.round((route.distanceMeters / 1000) * 10) / 10,
    distanceStatus: "verified",
    distanceSource: "google_routes",
    encodedPolyline: route.polyline?.encodedPolyline || ""
  };
}

async function listVehiclePhoto(id) {
  return database.prepare("SELECT original_name, content_type, size, contents FROM vehicle_photos WHERE vehicle_id = ?").get(id);
}

function requireRole(user, roles) {
  if (!roles.includes(user.role)) throw new HttpError(403, "ACCESS_DENIED", "Your account cannot access this operation.");
}

async function currentDriverVehicleIds(driverId) {
  const assignments = await database.prepare("SELECT vehicle_id FROM vehicle_assignments WHERE driver_id = ? AND ended_at IS NULL").all(driverId);
  return new Set(assignments.map((row) => row.vehicle_id));
}

function sanitizeDriverRecord(resource, record) {
  if (resource === "fuel" || resource === "maintenance") {
    const { cost, ...safeRecord } = record;
    return safeRecord;
  }
  if (resource === "activity") {
    const { amount, ...safeRecord } = record;
    return safeRecord;
  }
  return record;
}

async function handleApi(request, response, url, session) {
  const parts = url.pathname.split("/").filter(Boolean).map(decodeFileParam);
  const [, resource, resourceId, subresource, subId] = parts;
  const user = session?.user || null;

  if (request.method === "GET" && url.pathname === "/api/auth/session") {
    sendJson(response, 200, session
      ? { authenticated: true, user, csrfToken: session.csrfToken }
      : { authenticated: false });
    return;
  }
  if (request.method === "POST" && url.pathname === "/api/auth/login") {
    const body = await readJson(request, MAX_LOGIN_JSON_BYTES);
    const username = typeof body.username === "string" ? body.username.trim().slice(0, 48).toLowerCase() : "";
    const password = typeof body.password === "string" && body.password.length <= 128 ? body.password : "";
    if (loginIsLocked(username)) throw new HttpError(429, "LOGIN_RATE_LIMITED", "Too many sign-in attempts. Try again later.");
    const account = await database.prepare(`
      SELECT u.*, d.name AS driver_name
      FROM auth_users u LEFT JOIN drivers d ON d.id = u.driver_id
      WHERE u.username = ?
    `).get(username);
    const validPassword = passwordMatches(
      password,
      account?.password_salt || DUMMY_CREDENTIAL.salt,
      account?.password_hash || DUMMY_CREDENTIAL.hash
    );
    if (!account || !account.active || !validPassword) {
      recordLoginFailure(username);
      throw new HttpError(401, "INVALID_CREDENTIALS", "Username or password is incorrect.");
    }
    loginFailures.delete(username);
    const authSession = await createSession(account.id);
    setSessionCookie(response, authSession.token);
    sendJson(response, 200, {
      authenticated: true,
      user: publicUser(account),
      csrfToken: authSession.csrfToken
    });
    return;
  }
  if (request.method === "POST" && url.pathname === "/api/auth/logout") {
    await database.prepare("DELETE FROM auth_sessions WHERE token_hash = ?").run(session.tokenHash);
    clearSessionCookie(response);
    sendJson(response, 200, { ok: true });
    return;
  }
  if (request.method === "PUT" && url.pathname === "/api/auth/password") {
    const body = await readJson(request);
    const account = await database.prepare("SELECT id, password_salt, password_hash FROM auth_users WHERE id = ?").get(user.id);
    if (!passwordMatches(typeof body.currentPassword === "string" ? body.currentPassword : "", account.password_salt, account.password_hash)) {
      throw new HttpError(401, "CURRENT_PASSWORD_INVALID", "Current password is incorrect.");
    }
    await resetAuthPassword(user.id, body.newPassword);
    const authSession = await createSession(user.id);
    setSessionCookie(response, authSession.token);
    sendJson(response, 200, { ok: true, csrfToken: authSession.csrfToken });
    return;
  }
  if (url.pathname === "/api/auth/users") {
    requireRole(user, ["owner"]);
    if (request.method === "GET") {
      sendJson(response, 200, { users: await listAuthUsers() });
      return;
    }
    if (request.method === "POST") {
      sendJson(response, 201, { user: await createAuthUser(await readJson(request)) });
      return;
    }
  }
  if (resource === "auth" && resourceId === "users" && subresource && request.method === "PATCH") {
    requireRole(user, ["owner"]);
    const target = await requireRecord(database.prepare("SELECT id, role, active FROM auth_users WHERE id = ?"), subresource, "Account");
    const body = await readJson(request);
    if (typeof body.active !== "boolean") throw new HttpError(400, "INVALID_ACCOUNT_STATUS", "Choose whether this account is active.");
    if (!body.active && target.id === user.id) throw new HttpError(400, "CANNOT_DISABLE_SELF", "You cannot deactivate your own account.");
    if (!body.active && target.role === "owner") {
      const activeOwners = (await database.prepare("SELECT COUNT(*) AS count FROM auth_users WHERE role = 'owner' AND active = 1").get()).count;
      if (activeOwners <= 1) throw new HttpError(409, "LAST_OWNER", "At least one active owner account is required.");
    }
    await database.prepare("UPDATE auth_users SET active = ?, updated_at = ? WHERE id = ?").run(body.active ? 1 : 0, now(), target.id);
    if (!body.active) await database.prepare("DELETE FROM auth_sessions WHERE user_id = ?").run(target.id);
    sendJson(response, 200, { users: await listAuthUsers() });
    return;
  }
  if (resource === "auth" && resourceId === "users" && subresource && subId === "password" && request.method === "POST") {
    requireRole(user, ["owner"]);
    const body = await readJson(request);
    await resetAuthPassword(subresource, body.password);
    sendJson(response, 200, { ok: true });
    return;
  }
  if (request.method === "GET" && url.pathname === "/api/bootstrap") {
    sendJson(response, 200, await bootstrapData(user));
    return;
  }
  if (request.method === "GET" && url.pathname === "/api/counties") {
    sendJson(response, 200, await listCounties());
    return;
  }
  if (request.method === "POST" && url.pathname === "/api/routing/distance") {
    requireRole(user, ["owner", "manager"]);
    const body = await readJson(request);
    sendJson(response, 200, await calculateRoadDistance(body));
    return;
  }
  if (request.method === "GET" && url.pathname === "/api/reports/trips") {
    requireRole(user, ["owner", "manager"]);
    sendJson(response, 200, await reportTrips(url.searchParams));
    return;
  }
  if (request.method === "GET" && resource === "vehicles" && resourceId && subresource === "photo") {
    if (user.role === "driver" && !(await currentDriverVehicleIds(user.driverId)).has(resourceId)) {
      throw new HttpError(403, "ACCESS_DENIED", "Your account cannot access this vehicle photo.");
    }
    const photo = await listVehiclePhoto(resourceId);
    if (!photo) throw new HttpError(404, "FILE_NOT_FOUND", "Vehicle photo was not found.");
    sendDownload(response, photo);
    return;
  }
  if (request.method === "GET" && resource === "vehicles" && resourceId && subresource === "history") {
    requireRole(user, ["owner", "manager"]);
    sendJson(response, 200, await vehicleHistory(resourceId));
    return;
  }
  if (request.method === "GET" && resource === "drivers" && resourceId && subresource === "history") {
    if (user.role === "driver" && resourceId !== user.driverId) throw new HttpError(403, "ACCESS_DENIED", "Your account cannot access this driver history.");
    const history = await driverHistory(resourceId);
    if (user.role === "driver") {
      history.trips = history.trips.map(sanitizeDriverTrip);
      history.allowances = [];
    }
    sendJson(response, 200, history);
    return;
  }
  if (request.method === "GET" && resource === "trips" && resourceId && subresource === "documents" && subId) {
    if (user.role === "driver") throw new HttpError(403, "ACCESS_DENIED", "Trip documents are not available to driver accounts.");
    const file = await database.prepare("SELECT original_name, content_type, size, contents FROM trip_documents WHERE id = ? AND trip_id = ?").get(subId, resourceId);
    sendDownload(response, file);
    return;
  }
  if (resource === "trips" && resourceId && !subresource && request.method === "GET") {
    const trip = await getTrip(resourceId);
    if (!trip) throw new HttpError(404, "NOT_FOUND", "Trip was not found.");
    if (user.role === "driver" && trip.driverId !== user.driverId) throw new HttpError(403, "ACCESS_DENIED", "Your account cannot access this trip.");
    sendJson(response, 200, user.role === "driver" ? sanitizeDriverTrip(trip) : trip);
    return;
  }
  if (resource === "trips" && !resourceId && request.method === "GET") {
    const trips = await listTrips();
    sendJson(response, 200, user.role === "driver"
      ? trips.filter((trip) => trip.driverId === user.driverId).map(sanitizeDriverTrip)
      : trips);
    return;
  }
  if (resource === "trips" && !subresource && ["POST", "PUT"].includes(request.method)) {
    if (request.method === "PUT" && !resourceId) throw new HttpError(404, "NOT_FOUND", "Trip was not found.");
    sendJson(response, request.method === "POST" ? 201 : 200, await saveTrip(await readJson(request), resourceId || null));
    return;
  }
  if (resource === "trips" && resourceId && !subresource && request.method === "DELETE") {
    await deleteResource("trips", resourceId);
    sendJson(response, 200, { ok: true });
    return;
  }
  if (resource === "vehicles" && request.method === "GET") {
    const vehicle = resourceId ? await getVehicle(resourceId) : null;
    if (resourceId && !vehicle) throw new HttpError(404, "NOT_FOUND", "Vehicle was not found.");
    const vehicleIds = user.role === "driver" ? await currentDriverVehicleIds(user.driverId) : null;
    if (resourceId && vehicleIds && !vehicleIds.has(resourceId)) throw new HttpError(403, "ACCESS_DENIED", "Your account cannot access this vehicle.");
    sendJson(response, 200, resourceId ? vehicle : (await listVehicles()).filter((item) => !vehicleIds || vehicleIds.has(item.id)));
    return;
  }
  if (resource === "vehicles" && ["POST", "PUT"].includes(request.method) && !subresource) {
    if (request.method === "PUT" && !resourceId) throw new HttpError(404, "NOT_FOUND", "Vehicle was not found.");
    sendJson(response, request.method === "POST" ? 201 : 200, await saveVehicle(await readJson(request), resourceId || null));
    return;
  }
  if (resource === "drivers" && request.method === "GET") {
    const driver = resourceId ? await getDriver(resourceId) : null;
    if (resourceId && !driver) throw new HttpError(404, "NOT_FOUND", "Driver was not found.");
    if (user.role === "driver" && resourceId && resourceId !== user.driverId) throw new HttpError(403, "ACCESS_DENIED", "Your account cannot access this driver.");
    sendJson(response, 200, resourceId ? driver : (await listDrivers()).filter((item) => user.role !== "driver" || item.id === user.driverId));
    return;
  }
  if (resource === "drivers" && ["POST", "PUT"].includes(request.method) && !subresource) {
    if (request.method === "PUT" && !resourceId) throw new HttpError(404, "NOT_FOUND", "Driver was not found.");
    sendJson(response, request.method === "POST" ? 201 : 200, await saveDriver(await readJson(request), resourceId || null));
    return;
  }
  if (["vehicles", "drivers"].includes(resource) && resourceId && request.method === "DELETE") {
    await deleteResource(resource, resourceId);
    sendJson(response, 200, { ok: true });
    return;
  }
  if (GENERIC_RESOURCES[resource]) {
    if (request.method === "GET" && !resourceId) {
      if (user.role === "driver") throw new HttpError(403, "ACCESS_DENIED", "Business records are not available to driver accounts.");
      const records = await listGeneric(resource);
      sendJson(response, 200, records);
      return;
    }
    if (["POST", "PUT"].includes(request.method) && !subresource) {
      if (request.method === "PUT" && !resourceId) throw new HttpError(404, "NOT_FOUND", "Record was not found.");
      sendJson(response, request.method === "POST" ? 201 : 200, await saveGeneric(resource, await readJson(request), resourceId || null));
      return;
    }
    if (request.method === "DELETE" && resourceId) {
      await deleteResource(resource, resourceId);
      sendJson(response, 200, { ok: true });
      return;
    }
  }
  throw new HttpError(404, "NOT_FOUND", "API endpoint was not found.");
}

function serveStatic(response, pathname) {
  const entry = STATIC_FILES.get(pathname);
  if (!entry) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
    return;
  }
  const filePath = path.join(ROOT, entry[0]);
  fs.readFile(filePath, (error, contents) => {
    if (error) {
      console.error("Could not read static app file.", error);
      response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Application file could not be read.");
      return;
    }
    response.writeHead(200, {
      "Content-Type": entry[1],
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
      "Cache-Control": "no-cache"
    });
    response.end(contents);
  });
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host || "127.0.0.1"}`);
    if (url.pathname === "/healthz" && request.method === "GET") {
      sendJson(response, 200, { ok: true });
      return;
    }
    if (url.pathname.startsWith("/api/")) {
      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        assertSameOrigin(request);
        await handleApi(request, response, url, null);
        return;
      }
      if (url.pathname === "/api/auth/session" && request.method === "GET") {
        await handleApi(request, response, url, await findSession(request));
        return;
      }
      const session = await requireSession(request);
      if (!["GET", "HEAD"].includes(request.method)) {
        assertSameOrigin(request);
        assertCsrf(session, request);
        if (session.user.role === "driver" && !["/api/auth/logout", "/api/auth/password"].includes(url.pathname)) {
          throw new HttpError(403, "ACCESS_DENIED", "Driver accounts cannot make this change.");
        }
      }
      await handleApi(request, response, url, session);
      return;
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      throw new HttpError(405, "METHOD_NOT_ALLOWED", "Only GET and HEAD are supported for static files.");
    }
    serveStatic(response, url.pathname);
  } catch (error) {
    const conflict = ["ERR_SQLITE_ERROR", "23505", "23503", "23514"].includes(error.code);
    const status = error instanceof HttpError ? error.status : conflict ? 409 : 500;
    if (!(error instanceof HttpError)) console.error("Request failed.", error);
    if (!response.headersSent) sendJson(response, status, {
      error: error instanceof HttpError ? error.message : "The request could not be completed.",
      code: error instanceof HttpError ? error.code : conflict ? "DATABASE_CONFLICT" : "INTERNAL_ERROR"
    });
    else response.destroy(error);
  }
});

async function startServer() {
  try {
    await initializeDatabase();
    await seedCounties();
    await seedFleet();
    await ensureBootstrapOwner();
  } catch (error) {
    console.error("Could not initialize the database or owner login.", error.message);
    await database.close();
    process.exitCode = 1;
    return;
  }
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`GIIRGIIR Transport listening on port ${PORT}`);
    console.log(database.kind === "postgres" ? "PostgreSQL database: configured" : `SQLite database: ${DATABASE_PATH}`);
    console.log(`Google Routes API: ${process.env.GOOGLE_MAPS_API_KEY ? "configured" : "not configured (manual distance entry enabled)"}`);
  });
}

startServer();

function shutdown() {
  server.close(async () => {
    await database.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
