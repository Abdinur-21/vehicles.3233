PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS counties (
  code TEXT PRIMARY KEY,
  name_en TEXT NOT NULL UNIQUE,
  name_so TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicles (
  id TEXT PRIMARY KEY,
  registration TEXT NOT NULL COLLATE NOCASE UNIQUE,
  vehicle_type TEXT NOT NULL,
  make_model TEXT NOT NULL DEFAULT '',
  year INTEGER,
  status TEXT NOT NULL DEFAULT 'Active',
  original_photo_requested INTEGER NOT NULL DEFAULT 0 CHECK (original_photo_requested IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS drivers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  license TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicle_assignments (
  id TEXT PRIMARY KEY,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  driver_id TEXT NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  started_at TEXT NOT NULL,
  ended_at TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS one_current_driver_per_vehicle
  ON vehicle_assignments(vehicle_id) WHERE ended_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS one_current_vehicle_per_driver
  ON vehicle_assignments(driver_id) WHERE ended_at IS NULL;
CREATE INDEX IF NOT EXISTS assignment_history_vehicle
  ON vehicle_assignments(vehicle_id, started_at DESC);
CREATE INDEX IF NOT EXISTS assignment_history_driver
  ON vehicle_assignments(driver_id, started_at DESC);

CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  vehicle_registration TEXT NOT NULL,
  vehicle_type TEXT NOT NULL,
  driver_id TEXT NOT NULL REFERENCES drivers(id) ON DELETE RESTRICT,
  driver_name TEXT NOT NULL,
  driver_phone TEXT,
  pickup_county TEXT NOT NULL REFERENCES counties(code),
  pickup_location TEXT NOT NULL,
  destination_county TEXT NOT NULL REFERENCES counties(code),
  destination_location TEXT NOT NULL,
  departure_date TEXT NOT NULL,
  delivery_date TEXT,
  distance_km REAL NOT NULL DEFAULT 0 CHECK (distance_km >= 0),
  distance_status TEXT NOT NULL DEFAULT 'manual' CHECK (distance_status IN ('manual', 'estimated', 'verified')),
  distance_source TEXT NOT NULL DEFAULT 'manual',
  cargo_type TEXT NOT NULL,
  cargo_description TEXT NOT NULL DEFAULT '',
  cargo_quantity REAL,
  cargo_unit TEXT NOT NULL DEFAULT '',
  customer TEXT NOT NULL DEFAULT '',
  transport_charge REAL NOT NULL DEFAULT 0 CHECK (transport_charge >= 0),
  amount_paid REAL NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  fuel_expenses REAL NOT NULL DEFAULT 0 CHECK (fuel_expenses >= 0),
  other_expenses REAL NOT NULL DEFAULT 0 CHECK (other_expenses >= 0),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Assigned', 'In progress', 'Delivered', 'Completed', 'Cancelled')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS trips_vehicle_date ON trips(vehicle_id, departure_date DESC);
CREATE INDEX IF NOT EXISTS trips_driver_date ON trips(driver_id, departure_date DESC);
CREATE INDEX IF NOT EXISTS trips_pickup_county ON trips(pickup_county);
CREATE INDEX IF NOT EXISTS trips_destination_county ON trips(destination_county);
CREATE INDEX IF NOT EXISTS trips_status ON trips(status);

CREATE TABLE IF NOT EXISTS trip_counters (
  year INTEGER PRIMARY KEY,
  last_value INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS trip_documents (
  id TEXT PRIMARY KEY,
  trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL CHECK (size >= 0),
  contents BLOB NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicle_photos (
  id TEXT PRIMARY KEY,
  vehicle_id TEXT NOT NULL UNIQUE REFERENCES vehicles(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL CHECK (size >= 0),
  contents BLOB NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fuel_records (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  litres REAL NOT NULL CHECK (litres >= 0),
  cost REAL NOT NULL CHECK (cost >= 0),
  odometer REAL,
  station TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS income_records (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  customer TEXT NOT NULL,
  trip_id TEXT REFERENCES trips(id) ON DELETE SET NULL,
  amount REAL NOT NULL CHECK (amount >= 0),
  method TEXT NOT NULL DEFAULT 'Cash',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount >= 0),
  paid_to TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS maintenance_records (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  service_type TEXT NOT NULL,
  description TEXT NOT NULL,
  cost REAL NOT NULL CHECK (cost >= 0),
  next_due TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS debts (
  id TEXT PRIMARY KEY,
  customer TEXT NOT NULL,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  description TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL CHECK (amount >= 0),
  balance REAL NOT NULL CHECK (balance >= 0),
  due_date TEXT,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicle_documents (
  id TEXT PRIMARY KEY,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  document_type TEXT NOT NULL,
  reference TEXT NOT NULL DEFAULT '',
  expiry_date TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_log (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  activity TEXT NOT NULL,
  activity_key TEXT,
  entity_key TEXT,
  vehicle_id TEXT REFERENCES vehicles(id) ON DELETE SET NULL,
  details TEXT NOT NULL DEFAULT '',
  amount REAL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS driver_allowances (
  id TEXT PRIMARY KEY,
  driver_id TEXT NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  trip_id TEXT REFERENCES trips(id) ON DELETE SET NULL,
  date TEXT NOT NULL,
  amount REAL NOT NULL CHECK (amount >= 0),
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS auth_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'driver')),
  driver_id TEXT UNIQUE REFERENCES drivers(id) ON DELETE RESTRICT,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK ((role = 'driver' AND driver_id IS NOT NULL) OR (role != 'driver' AND driver_id IS NULL))
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions(user_id);
CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires_at);
