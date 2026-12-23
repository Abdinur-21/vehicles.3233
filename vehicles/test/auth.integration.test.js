const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

const projectRoot = path.resolve(__dirname, "..");

async function availablePort() {
  const socket = net.createServer();
  await new Promise((resolve, reject) => {
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", resolve);
  });
  const { port } = socket.address();
  await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function waitForServer(baseUrl, child, output) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Test server exited during startup.\n${output()}`);
    try {
      const response = await fetch(`${baseUrl}/healthz`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Test server did not become ready.\n${output()}`);
}

async function request(baseUrl, route, { method = "GET", body, cookie, csrf, origin = baseUrl } = {}) {
  const headers = { Origin: origin };
  if (cookie) headers.Cookie = cookie;
  if (csrf) headers["X-CSRF-Token"] = csrf;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let payload;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = text;
  }
  return {
    response,
    payload,
    cookie: response.headers.get("set-cookie")?.split(";")[0]
  };
}

async function expectStatus(baseUrl, route, status, options) {
  const result = await request(baseUrl, route, options);
  assert.equal(result.response.status, status, `${options?.method || "GET"} ${route}: ${JSON.stringify(result.payload)}`);
  return result;
}

async function signIn(baseUrl, username, password) {
  const result = await expectStatus(baseUrl, "/api/auth/login", 200, {
    method: "POST",
    body: { username, password }
  });
  assert.ok(result.cookie?.startsWith("giirgiir_session="));
  assert.match(result.response.headers.get("set-cookie"), /HttpOnly/);
  assert.match(result.response.headers.get("set-cookie"), /SameSite=Strict/);
  return { cookie: result.cookie, csrf: result.payload.csrfToken, user: result.payload.user };
}

test("private portal enforces role permissions and preserves the fleet baseline", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "giirgiir-auth-"));
  const port = await availablePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  let output = "";
  const child = spawn(process.execPath, [path.join(projectRoot, "server.js")], {
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "development",
      PORT: String(port),
      DATABASE_URL: "",
      GIIRGIIR_DB_PATH: path.join(tempDir, "test.sqlite"),
      GIIRGIIR_BOOTSTRAP_USERNAME: "owner",
      GIIRGIIR_BOOTSTRAP_PASSWORD: "test-owner-password-2026",
      GIIRGIIR_BOOTSTRAP_DISPLAY_NAME: "Adan Hussein Ali"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  child.stdout.setEncoding("utf8").on("data", (chunk) => { output += chunk; });
  child.stderr.setEncoding("utf8").on("data", (chunk) => { output += chunk; });

  try {
    await waitForServer(baseUrl, child, () => output);
    await expectStatus(baseUrl, "/", 200);
    await expectStatus(baseUrl, "/api/auth/session", 200);
    for (const route of ["/api/bootstrap", "/api/vehicles", "/api/drivers", "/api/trips", "/api/income", "/api/reports/trips"]) {
      await expectStatus(baseUrl, route, 401);
    }
    await expectStatus(baseUrl, "/api/auth/login", 403, {
      method: "POST",
      body: { username: "owner", password: "test-owner-password-2026" },
      origin: "https://attacker.invalid"
    });

    const owner = await signIn(baseUrl, "owner", "test-owner-password-2026");
    const bootstrap = await expectStatus(baseUrl, "/api/bootstrap", 200, { cookie: owner.cookie });
    assert.equal(bootstrap.payload.vehicles.length, 13);
    assert.equal(new Set(bootstrap.payload.vehicles.map((vehicle) => vehicle.registration)).size, 13);
    assert.equal(bootstrap.payload.drivers.length, 13);
    assert.equal(bootstrap.payload.counties.length, 47);
    assert.equal(bootstrap.payload.drivers.find((driver) => driver.name === "Mohamed SH. Hussein").phone, null);

    await expectStatus(baseUrl, "/api/auth/users", 201, {
      method: "POST",
      cookie: owner.cookie,
      csrf: owner.csrf,
      body: { username: "manager", displayName: "Test Manager", role: "manager", password: "test-manager-password-2026" }
    });
    const vehicle = bootstrap.payload.vehicles.find((item) => item.registration === "KCM-504R");
    const driverRecord = bootstrap.payload.drivers.find((item) => item.id === vehicle.driverId);
    await expectStatus(baseUrl, "/api/auth/users", 201, {
      method: "POST",
      cookie: owner.cookie,
      csrf: owner.csrf,
      body: { username: "driver", displayName: "Test Driver", role: "driver", driverId: driverRecord.id, password: "test-driver-password-2026" }
    });

    const manager = await signIn(baseUrl, "manager", "test-manager-password-2026");
    await expectStatus(baseUrl, "/api/auth/users", 403, { cookie: manager.cookie });
    await expectStatus(baseUrl, "/api/trips", 403, { method: "POST", cookie: manager.cookie, body: {} });
    const trip = {
      vehicleId: vehicle.id,
      driverId: driverRecord.id,
      pickupCounty: "nairobi",
      pickupLocation: "Nairobi",
      destinationCounty: "mombasa",
      destinationLocation: "Mombasa",
      departureDate: "2026-03-01",
      distanceKm: 500,
      distanceStatus: "manual",
      cargoType: "cement",
      customer: "Private customer",
      transportCharge: 1000,
      amountPaid: 250,
      fuelExpenses: 200,
      otherExpenses: 50,
      status: "In progress",
      notes: "Business note",
      documents: [{ name: "receipt.pdf", contentType: "application/pdf", data: Buffer.from("%PDF-test").toString("base64") }]
    };
    const savedTrip = await expectStatus(baseUrl, "/api/trips", 201, {
      method: "POST",
      cookie: manager.cookie,
      csrf: manager.csrf,
      body: trip
    });
    assert.equal(savedTrip.payload.balance, 750);
    assert.equal(savedTrip.payload.totalExpenses, 250);
    assert.equal(savedTrip.payload.documents.length, 1);
    const report = await expectStatus(baseUrl, "/api/reports/trips", 200, { cookie: manager.cookie });
    assert.equal(report.payload.metrics.tripCount, 1);
    assert.equal(report.payload.metrics.totalRevenue, 1000);

    const driver = await signIn(baseUrl, "driver", "test-driver-password-2026");
    const driverData = await expectStatus(baseUrl, "/api/bootstrap", 200, { cookie: driver.cookie });
    assert.equal(driverData.payload.vehicles.length, 1);
    assert.equal(driverData.payload.trips.length, 1);
    assert.equal(driverData.payload.trips[0].customer, "");
    assert.deepEqual(driverData.payload.trips[0].documents, []);
    for (const key of ["transportCharge", "amountPaid", "balance", "fuelExpenses", "otherExpenses", "profit"]) {
      assert.equal(Object.hasOwn(driverData.payload.trips[0], key), false);
    }
    for (const key of ["income", "expenses", "debts", "fuel", "maintenance", "documents", "activity"]) {
      assert.deepEqual(driverData.payload[key], []);
      await expectStatus(baseUrl, `/api/${key}`, 403, { cookie: driver.cookie });
    }
    await expectStatus(baseUrl, `/api/trips/${savedTrip.payload.id}/documents/${savedTrip.payload.documents[0].id}`, 403, { cookie: driver.cookie });
    await expectStatus(baseUrl, "/api/reports/trips", 403, { cookie: driver.cookie });

    const users = await expectStatus(baseUrl, "/api/auth/users", 200, { cookie: owner.cookie });
    const managerUser = users.payload.users.find((item) => item.username === "manager");
    await expectStatus(baseUrl, `/api/auth/users/${managerUser.id}/password`, 200, {
      method: "POST",
      cookie: owner.cookie,
      csrf: owner.csrf,
      body: { password: "reset-manager-password-2026" }
    });
    await expectStatus(baseUrl, "/api/bootstrap", 401, { cookie: manager.cookie });
  } finally {
    if (child.exitCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill();
      await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 5000))]);
      if (child.exitCode === null) child.kill("SIGKILL");
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
