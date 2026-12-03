const LANGUAGE_STORAGE_KEY = "giirgiir-language";
const LANGUAGE_CODES = ["en", "so"];
const translations = window.GIIRGIIR_TRANSLATIONS;

if (!translations?.en || !translations?.so) {
  throw new Error("Both English and Somali translation files must be loaded before the application.");
}

const navigation = [
  { groupKey: "nav.groupOverview", items: [{ id: "overview", labelKey: "nav.overview", icon: "⌂" }] },
  { groupKey: "nav.groupFleet", items: [
    { id: "vehicles", labelKey: "nav.vehicles", icon: "▣" },
    { id: "drivers", labelKey: "nav.drivers", icon: "♙" },
    { id: "trips", labelKey: "nav.trips", icon: "⇢" },
    { id: "fuel", labelKey: "nav.fuel", icon: "◉" },
    { id: "maintenance", labelKey: "nav.maintenance", icon: "⚙" },
    { id: "documents", labelKey: "nav.documents", icon: "▤", badge: true }
  ] },
  { groupKey: "nav.groupFinance", items: [
    { id: "income", labelKey: "nav.income", icon: "↗" },
    { id: "expenses", labelKey: "nav.expenses", icon: "↙" },
    { id: "debts", labelKey: "nav.debts", icon: "◷" },
    { id: "activity", labelKey: "nav.activity", icon: "◷" },
    { id: "reports", labelKey: "nav.reports", icon: "▥" }
  ] }
];

const sectionInfo = {
  vehicles: { titleKey: "section.vehicles.title", subtitleKey: "section.vehicles.subtitle", singularKey: "section.vehicles.singular", emptyKey: "nav.vehicles", columns: [
    ["photo", "column.photo"], ["registration", "column.registration"], ["vehicleType", "column.vehicleType"], ["driverId", "column.assignedDriver"], ["driverPhone", "column.phone"], ["status", "column.status"], ["accountIncome", "column.tripIncome"], ["accountCosts", "column.fleetCosts"], ["account", "column.netAccount"]
  ] },
  drivers: { titleKey: "section.drivers.title", subtitleKey: "section.drivers.subtitle", singularKey: "section.drivers.singular", emptyKey: "nav.drivers", columns: [
    ["name", "column.driver"], ["phone", "column.phone"], ["license", "column.license"], ["vehicleId", "column.assignedVehicle"], ["status", "column.status"]
  ] },
  trips: { titleKey: "section.trips.title", subtitleKey: "section.trips.subtitle", singularKey: "section.trips.singular", emptyKey: "nav.trips", columns: [
    ["reference", "column.tripReference"], ["departureDate", "column.date"], ["route", "column.route"], ["registration", "column.vehicle"], ["vehicleType", "column.vehicleType"], ["driverName", "column.driver"], ["driverPhone", "column.phone"], ["distanceKm", "column.distance"], ["distanceStatus", "column.distanceStatus"], ["cargoType", "column.cargo"], ["customer", "column.customer"], ["transportCharge", "column.fare"], ["amountPaid", "column.amountPaid"], ["balance", "column.balanceDue"], ["totalExpenses", "column.tripExpenses"], ["status", "column.status"], ["documents", "column.documents"]
  ] },
  fuel: { titleKey: "section.fuel.title", subtitleKey: "section.fuel.subtitle", singularKey: "section.fuel.singular", emptyKey: "nav.fuel", columns: [
    ["date", "column.date"], ["vehicleId", "column.vehicle"], ["litres", "column.litres"], ["cost", "column.cost"], ["odometer", "column.odometer"], ["station", "column.supplier"]
  ] },
  income: { titleKey: "section.income.title", subtitleKey: "section.income.subtitle", singularKey: "section.income.singular", emptyKey: "nav.income", columns: [
    ["date", "column.date"], ["vehicleId", "column.vehicle"], ["customer", "column.customer"], ["tripId", "column.trip"], ["amount", "column.amount"], ["method", "column.paymentMethod"]
  ] },
  expenses: { titleKey: "section.expenses.title", subtitleKey: "section.expenses.subtitle", singularKey: "section.expenses.singular", emptyKey: "nav.expenses", columns: [
    ["date", "column.date"], ["vehicleId", "column.vehicle"], ["category", "column.category"], ["description", "column.description"], ["amount", "column.amount"], ["paidTo", "column.paidTo"]
  ] },
  maintenance: { titleKey: "section.maintenance.title", subtitleKey: "section.maintenance.subtitle", singularKey: "section.maintenance.singular", emptyKey: "nav.maintenance", columns: [
    ["date", "column.date"], ["vehicleId", "column.vehicle"], ["serviceType", "column.serviceType"], ["description", "column.description"], ["cost", "column.cost"], ["nextDue", "column.nextDue"]
  ] },
  debts: { titleKey: "section.debts.title", subtitleKey: "section.debts.subtitle", singularKey: "section.debts.singular", emptyKey: "nav.debts", columns: [
    ["customer", "column.customer"], ["vehicleId", "column.vehicle"], ["description", "column.details"], ["amount", "column.original"], ["balance", "column.balanceDue"], ["dueDate", "column.dueDate"], ["status", "column.status"]
  ] },
  documents: { titleKey: "section.documents.title", subtitleKey: "section.documents.subtitle", singularKey: "section.documents.singular", emptyKey: "nav.documents", columns: [
    ["vehicleId", "column.vehicle"], ["documentType", "column.document"], ["reference", "column.reference"], ["expiryDate", "column.expiryDate"], ["status", "column.status"]
  ] },
  activity: { titleKey: "section.activity.title", subtitleKey: "section.activity.subtitle", singularKey: "section.activity.singular", emptyKey: "nav.activity", columns: [
    ["date", "column.date"], ["activity", "column.activity"], ["vehicleId", "column.vehicle"], ["details", "column.details"], ["amount", "column.amount"]
  ] },
  reports: { titleKey: "section.reports.title", subtitleKey: "section.reports.subtitle", singularKey: "nav.reports", emptyKey: "nav.reports", columns: [] }
};

const CARGO_TYPES = ["relief", "cement", "stones", "gypsum", "sand", "food", "building", "general", "livestock", "other"];

const fields = {
  vehicles: [
    { key: "registration", labelKey: "field.registrationNumber", required: true },
    { key: "vehicleType", labelKey: "field.vehicleType", type: "select", options: ["BULLING", "SHACMAN", "ACTROS", "HOWO", "Truck", "Van", "Bus", "Pickup", "Trailer", "Other"] },
    { key: "makeModel", labelKey: "field.makeModel" },
    { key: "year", labelKey: "field.year", type: "number" },
    { key: "driverId", labelKey: "field.assignedDriver", type: "reference", ref: "drivers", emptyKey: "dialog.unassigned" },
    { key: "status", labelKey: "field.status", type: "select", options: ["Active", "In service", "Idle"] },
    { key: "photo", labelKey: "field.vehiclePhoto", type: "file", accept: "image/jpeg,image/png,image/webp", helpKey: "photo.uploadHelp" }
  ],
  drivers: [
    { key: "name", labelKey: "field.fullName", required: true },
    { key: "phone", labelKey: "field.phoneNumber" },
    { key: "license", labelKey: "field.licenseNumber" },
    { key: "vehicleId", labelKey: "field.assignedVehicle", type: "reference", ref: "vehicles", emptyKey: "dialog.unassigned" },
    { key: "status", labelKey: "field.status", type: "select", options: ["Active", "On leave", "Inactive"] }
  ],
  trips: [
    { key: "departureDate", labelKey: "field.departureDate", type: "date", required: true },
    { key: "deliveryDate", labelKey: "field.deliveryDate", type: "date" },
    { key: "vehicleId", labelKey: "field.vehicle", type: "reference", ref: "vehicles", required: true },
    { key: "driverId", labelKey: "field.driver", type: "reference", ref: "drivers", required: true },
    { key: "driverPhone", labelKey: "field.phoneNumber", type: "readonly" },
    { key: "pickupCounty", labelKey: "field.pickupCounty", type: "county", required: true },
    { key: "pickupLocation", labelKey: "field.pickupLocation", required: true },
    { key: "destinationCounty", labelKey: "field.destinationCounty", type: "county", required: true },
    { key: "destinationLocation", labelKey: "field.destinationLocation", required: true },
    { key: "distanceKm", labelKey: "field.roadDistance", type: "distance", required: true },
    { key: "distanceStatus", labelKey: "field.distanceStatus", type: "select", options: ["manual", "estimated", "verified"], optionPrefix: "distance.status" },
    { key: "cargoType", labelKey: "field.cargoType", type: "cargo", required: true },
    { key: "cargoDescription", labelKey: "field.cargoDescription", type: "textarea" },
    { key: "cargoQuantity", labelKey: "field.cargoQuantity", type: "number" },
    { key: "cargoUnit", labelKey: "field.cargoUnit" },
    { key: "customer", labelKey: "field.customer" },
    { key: "transportCharge", labelKey: "field.transportCharge", type: "number", required: true },
    { key: "amountPaid", labelKey: "field.amountPaid", type: "number", required: true },
    { key: "fuelExpenses", labelKey: "field.fuelExpenses", type: "number", required: true },
    { key: "otherExpenses", labelKey: "field.otherTripExpenses", type: "number", required: true },
    { key: "status", labelKey: "field.status", type: "select", options: ["Pending", "Assigned", "In progress", "Delivered", "Completed", "Cancelled"] },
    { key: "notes", labelKey: "field.notes", type: "textarea" },
    { key: "documents", labelKey: "field.tripDocuments", type: "file", accept: "application/pdf,image/jpeg,image/png,image/webp", multiple: true, helpKey: "trip.documentsHelp" }
  ],
  fuel: [
    { key: "date", labelKey: "field.date", type: "date", required: true },
    { key: "vehicleId", labelKey: "field.vehicle", type: "reference", ref: "vehicles", required: true },
    { key: "litres", labelKey: "field.litres", type: "number", required: true },
    { key: "cost", labelKey: "field.totalCost", type: "number", required: true },
    { key: "odometer", labelKey: "field.odometer", type: "number" },
    { key: "station", labelKey: "field.supplierStation" }
  ],
  income: [
    { key: "date", labelKey: "field.dateReceived", type: "date", required: true },
    { key: "vehicleId", labelKey: "field.vehicle", type: "reference", ref: "vehicles", required: true },
    { key: "customer", labelKey: "field.customer", required: true },
    { key: "tripId", labelKey: "field.relatedTrip", type: "reference", ref: "trips", emptyKey: "dialog.noLinkedTrip" },
    { key: "amount", labelKey: "field.amountReceived", type: "number", required: true },
    { key: "method", labelKey: "field.paymentMethod", type: "select", options: ["Cash", "Mobile money", "Bank transfer", "Other"] }
  ],
  expenses: [
    { key: "date", labelKey: "field.date", type: "date", required: true },
    { key: "vehicleId", labelKey: "field.vehicle", type: "reference", ref: "vehicles", required: true },
    { key: "category", labelKey: "field.category", type: "select", options: ["Tolls", "Insurance", "Salaries", "Supplies", "Other"] },
    { key: "description", labelKey: "field.description", required: true },
    { key: "amount", labelKey: "field.amount", type: "number", required: true },
    { key: "paidTo", labelKey: "field.paidTo" }
  ],
  maintenance: [
    { key: "date", labelKey: "field.serviceDate", type: "date", required: true },
    { key: "vehicleId", labelKey: "field.vehicle", type: "reference", ref: "vehicles", required: true },
    { key: "serviceType", labelKey: "field.serviceType", type: "select", options: ["Repair", "Routine service", "Inspection", "Tyres", "Other"] },
    { key: "description", labelKey: "field.description", required: true },
    { key: "cost", labelKey: "field.cost", type: "number", required: true },
    { key: "nextDue", labelKey: "field.nextService", type: "date" }
  ],
  debts: [
    { key: "customer", labelKey: "field.customerName", required: true },
    { key: "vehicleId", labelKey: "field.vehicle", type: "reference", ref: "vehicles", required: true },
    { key: "description", labelKey: "field.details" },
    { key: "amount", labelKey: "field.originalAmount", type: "number", required: true },
    { key: "balance", labelKey: "field.balanceDue", type: "number", required: true },
    { key: "dueDate", labelKey: "field.dueDate", type: "date" },
    { key: "status", labelKey: "field.status", type: "select", options: ["Outstanding", "Partially paid", "Paid", "Overdue"] }
  ],
  documents: [
    { key: "vehicleId", labelKey: "field.vehicle", type: "reference", ref: "vehicles", required: true },
    { key: "documentType", labelKey: "field.documentType", type: "select", options: ["Registration", "Insurance", "Road permit", "Inspection", "Other"] },
    { key: "reference", labelKey: "field.referenceNumber" },
    { key: "expiryDate", labelKey: "field.expiryDate", type: "date", required: true },
    { key: "status", labelKey: "field.status", type: "select", options: ["Valid", "Renewal in progress", "Expired"] }
  ],
  activity: [
    { key: "date", labelKey: "field.date", type: "date", required: true },
    { key: "activity", labelKey: "field.activity", required: true },
    { key: "vehicleId", labelKey: "field.vehicle", type: "reference", ref: "vehicles", emptyKey: "dialog.none" },
    { key: "details", labelKey: "field.notes", type: "textarea" },
    { key: "amount", labelKey: "field.amount", type: "number" }
  ]
};

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function emptyData() {
  return { vehicles: [], drivers: [], trips: [], counties: [], fuel: [], income: [], expenses: [], maintenance: [], debts: [], documents: [], activity: [], settings: {} };
}

function loadLanguagePreference() {
  try {
    const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return LANGUAGE_CODES.includes(savedLanguage) ? savedLanguage : "en";
  } catch (error) {
    console.error("Could not load the saved language preference.", error);
    return "en";
  }
}

let data = emptyData();
let activeSection = "overview";
let authUser = null;
let csrfToken = "";
let loginErrorKey = "";
let managedUsers = [];
let activeRole = "owner";
let currentLanguage = loadLanguagePreference();
let selectedDriverId = "";
let editingId = null;
let formErrorState = null;
let toastTimer;
let lastToast = null;
let dataLoadFailed = false;
let reportResults = null;
let reportRequestId = 0;
let reportFilters = { vehicleId: "", driverId: "", pickupCounty: "", destinationCounty: "", cargoType: "", from: "", to: "", status: "" };
let distanceMessageKey = "distance.manualAvailable";
let distanceMessageVariables = {};

const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const numeric = (value) => Number(value || 0);
const money = (value) => {
  const amount = numeric(value);
  const formattedAmount = new Intl.NumberFormat(currentLanguage === "so" ? "so-KE" : "en-KE", {
    maximumFractionDigits: 0
  }).format(Math.abs(amount));
  return `${amount < 0 ? "-" : ""}KSh ${formattedAmount}`;
};
const today = () => localDateString(new Date());
const localeCode = () => currentLanguage === "so" ? "so-SO" : "en-US";

function getTranslation(language, key) {
  return key.split(".").reduce((value, part) => value && value[part], translations[language]);
}

function t(key, variables = {}) {
  let template = getTranslation(currentLanguage, key);
  if (typeof template !== "string") template = getTranslation("en", key);
  if (typeof template !== "string") {
    console.warn(`Missing translation key: ${key}`);
    return key;
  }
  return template.replace(/\{\{(\w+)\}\}/g, (_, name) => String(variables[name] ?? ""));
}

function manualDistanceMessageKey() {
  return data.settings.routingConfigured ? "distance.manualConfigured" : "distance.notConfigured";
}

function translatedValue(value) {
  return getTranslation(currentLanguage, `value.${value}`) ? t(`value.${value}`) : String(value ?? "—");
}

function dateLabel(value) {
  if (!value) return "—";
  const date = new Date(`${value}T12:00:00`);
  const day = date.getDate().toLocaleString(localeCode());
  const month = t(`date.months.${date.getMonth()}`);
  const year = String(date.getFullYear());
  return currentLanguage === "so" ? `${day} ${month} ${year}` : `${t(`date.monthsShort.${date.getMonth()}`)} ${day}, ${year}`;
}

function shortDateLabel(value) {
  const date = new Date(`${value}T12:00:00`);
  const day = date.getDate().toLocaleString(localeCode());
  const month = t(`date.monthsShort.${date.getMonth()}`);
  return currentLanguage === "so" ? `${day} ${month}` : `${month} ${day}`;
}

function fullDateLabel(date) {
  const weekday = t(`date.weekdays.${date.getDay()}`);
  const day = date.getDate().toLocaleString(localeCode());
  const month = t(`date.months.${date.getMonth()}`);
  const year = String(date.getFullYear());
  return `${weekday}, ${day} ${month} ${year}`;
}

function applyStaticTranslations() {
  document.documentElement.lang = currentLanguage;
  document.title = t("app.title");
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute("aria-label", t(element.dataset.i18nAriaLabel));
  });
  const appLanguageSelect = $("#language-select");
  const loginLanguageSelect = $("#login-language-select");
  if (appLanguageSelect) appLanguageSelect.value = currentLanguage;
  if (loginLanguageSelect) loginLanguageSelect.value = currentLanguage;
}

async function apiRequest(url, options = {}) {
  try {
    const method = (options.method || "GET").toUpperCase();
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (!["GET", "HEAD"].includes(method) && csrfToken && url !== "/api/auth/login") {
      headers["X-CSRF-Token"] = csrfToken;
    }
    const response = await fetch(url, {
      ...options,
      credentials: "same-origin",
      headers
    });
    const payload = await response.json();
    if (!response.ok) {
      const error = new Error(payload.error || "Request failed.");
      error.code = payload.code || "REQUEST_FAILED";
      error.status = response.status;
      if (response.status === 401 && !["/api/auth/login", "/api/auth/session"].includes(url)) {
        showLogin("auth.sessionExpired");
      }
      throw error;
    }
    return payload;
  } catch (error) {
    if (!error.code) error.code = "NETWORK_ERROR";
    throw error;
  }
}

function apiErrorKey(error) {
  const keys = {
    DUPLICATE_REGISTRATION: "validation.duplicateRegistration",
    DRIVER_ASSIGNMENT_MISMATCH: "validation.driverAssignmentMismatch",
    PAID_EXCEEDS_CHARGE: "validation.paidExceedsCharge",
    INVALID_COUNTY: "validation.invalidCounty",
    INVALID_CARGO_TYPE: "validation.invalidCargo",
    ROUTING_NOT_CONFIGURED: "distance.notConfigured",
    ROUTING_PROVIDER_ERROR: "distance.routingFailed",
    ROUTE_NOT_FOUND: "distance.routeNotFound",
    NETWORK_ERROR: "api.connectionFailed",
    DATABASE_CONFLICT: "api.conflict",
    PHOTO_TOO_LARGE: "validation.photoTooLarge",
    PHOTO_ALREADY_EXISTS: "validation.photoAlreadyExists",
    DOCUMENT_TOO_LARGE: "validation.documentTooLarge",
    INVALID_PHOTO_TYPE: "validation.invalidPhoto",
    INVALID_DOCUMENT_TYPE: "validation.invalidDocument",
    AUTH_REQUIRED: "auth.sessionExpired",
    ACCESS_DENIED: "auth.accessDenied",
    INVALID_CREDENTIALS: "auth.invalidCredentials",
    LOGIN_RATE_LIMITED: "auth.loginRateLimited",
    ORIGIN_REJECTED: "auth.requestDenied",
    CSRF_REJECTED: "auth.sessionExpired",
    WEAK_PASSWORD: "auth.weakPassword",
    INVALID_USERNAME: "auth.invalidUsername",
    INVALID_ROLE: "auth.invalidRole",
    DRIVER_ACCOUNT_EXISTS: "auth.driverAccountExists",
    USERNAME_EXISTS: "auth.usernameExists",
    LAST_OWNER: "auth.lastOwner",
    CANNOT_DISABLE_SELF: "auth.cannotDisableSelf",
    CURRENT_PASSWORD_INVALID: "auth.currentPasswordInvalid"
  };
  return keys[error.code] || "api.requestFailed";
}

async function loadAppData() {
  try {
    data = await apiRequest("/api/bootstrap");
    dataLoadFailed = false;
    render();
    return true;
  } catch (error) {
    dataLoadFailed = true;
    console.error("Could not load fleet records from the local database.", error);
    render();
    return false;
  }
}

function showLogin(errorKey = "") {
  authUser = null;
  csrfToken = "";
  loginErrorKey = errorKey;
  activeRole = "owner";
  activeSection = "overview";
  selectedDriverId = "";
  managedUsers = [];
  data = emptyData();
  for (const selector of ["#record-dialog", "#history-dialog", "#account-dialog"]) {
    const dialog = $(selector);
    if (dialog.open) dialog.close();
  }
  $("#app-shell").classList.add("is-hidden");
  $("#login-shell").classList.remove("is-hidden");
  $("#login-error").textContent = errorKey ? t(errorKey) : "";
  $("#login-password").value = "";
  applyStaticTranslations();
}

function acceptSession(session) {
  authUser = session.user;
  csrfToken = session.csrfToken;
  loginErrorKey = "";
  activeRole = authUser.role;
  selectedDriverId = authUser.driverId;
  activeSection = "overview";
  $("#login-shell").classList.add("is-hidden");
  $("#app-shell").classList.remove("is-hidden");
}

async function initializeAuthentication() {
  applyStaticTranslations();
  try {
    const session = await apiRequest("/api/auth/session");
    if (!session.authenticated) {
      showLogin();
      return;
    }
    acceptSession(session);
    await loadAppData();
  } catch (error) {
    console.error("Could not restore the sign-in session.", error);
    showLogin(error.code === "NETWORK_ERROR" ? "api.connectionFailed" : "api.requestFailed");
  }
}

function vehicleName(id) {
  const vehicle = data.vehicles.find((item) => item.id === id);
  return vehicle ? vehicle.registration : t("dialog.unassigned");
}

function driverName(id) {
  const driver = data.drivers.find((item) => item.id === id);
  return driver ? driver.name : t("dialog.unassigned");
}

function countyName(code) {
  const county = data.counties.find((item) => item.code === code);
  if (!county) return code || "—";
  const translated = getTranslation(currentLanguage, `county.${code}`);
  return typeof translated === "string" ? translated : currentLanguage === "so" ? county.nameSo : county.nameEn;
}

function tripRoute(item) {
  if (!item) return "—";
  return `${item.pickupLocation}, ${countyName(item.pickupCounty)} → ${item.destinationLocation}, ${countyName(item.destinationCounty)}`;
}

function tripRouteLink(item) {
  const origin = encodeURIComponent(`${item.pickupLocation}, ${countyName(item.pickupCounty)}, Kenya`);
  const destination = encodeURIComponent(`${item.destinationLocation}, ${countyName(item.destinationCounty)}, Kenya`);
  const mapUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
  return `<a class="trip-route route-map-link" href="${escapeHtml(mapUrl)}" target="_blank" rel="noopener"><span class="route-dot"></span>${escapeHtml(tripRoute(item))}</a>`;
}

function filteredData(section) {
  const rows = data[section] || [];
  if (activeRole !== "driver") return rows;
  const driver = data.drivers.find((item) => item.id === selectedDriverId);
  const vehicleIds = new Set([driver?.vehicleId, ...data.vehicles.filter((item) => item.driverId === selectedDriverId).map((item) => item.id)].filter(Boolean));
  if (section === "drivers") return rows.filter((item) => item.id === selectedDriverId);
  if (section === "vehicles") return rows.filter((item) => vehicleIds.has(item.id));
  if (section === "trips") return rows.filter((item) => item.driverId === selectedDriverId);
  if (["fuel", "maintenance", "documents", "activity"].includes(section)) return rows.filter((item) => vehicleIds.has(item.vehicleId));
  return [];
}

function allowedSections() {
  const driverSections = new Set(["overview", "vehicles", "trips"]);
  return activeRole === "driver" ? navigation.map((group) => ({ ...group, items: group.items.filter((item) => driverSections.has(item.id)) })).filter((group) => group.items.length) : navigation;
}

function renderNavigation() {
  $("#primary-nav").innerHTML = allowedSections().map((group) =>
    `<div class="nav-label">${t(group.groupKey)}</div>${group.items.map((item) =>
      `<button class="nav-item ${activeSection === item.id ? "active" : ""}" data-section="${item.id}" aria-label="${escapeHtml(t(item.labelKey))}"><span class="nav-icon">${item.icon}</span><span>${t(item.labelKey)}</span>${item.badge && activeRole !== "driver" ? `<span class="nav-badge">${data.documents.filter((doc) => daysUntil(doc.expiryDate) <= 30).length}</span>` : ""}</button>`
    ).join("")}`
  ).join("");
}

function daysUntil(value) {
  return Math.ceil((new Date(`${value}T00:00:00`) - new Date(`${today()}T00:00:00`)) / 86400000);
}

function setHeader() {
  const section = sectionInfo[activeSection];
  const driver = data.drivers.find((item) => item.id === selectedDriverId);
  const isDriver = activeRole === "driver";
  const displayName = authUser?.displayName || "";
  const hour = new Date().getHours();
  const greetingKey = hour < 12 ? "dashboard.morning" : hour < 18 ? "dashboard.afternoon" : "dashboard.evening";
  const sectionTitle = section ? t(section.titleKey) : t("nav.overview");
  $("#page-crumb").textContent = sectionTitle;
  const pageTitle = activeSection !== "overview"
    ? sectionTitle
    : isDriver
      ? t("dashboard.welcome", { name: displayName || driver?.name || t("role.driver") })
      : `${t(greetingKey)}, ${displayName}`;
  $("#page-title").innerHTML = `${escapeHtml(pageTitle)} <span class="wave">✦</span>`;
  $("#page-subtitle").textContent = section
    ? t(section.subtitleKey)
    : isDriver ? t("dashboard.driverSubtitle") : t("section.overview.subtitle");
  $("#page-eyebrow").textContent = fullDateLabel(new Date()).toLocaleUpperCase(localeCode());
  $("#add-record").classList.toggle("is-hidden", isDriver || activeSection === "overview" || activeSection === "reports" || dataLoadFailed);
  $("#add-label").textContent = t("dialog.addRecord", { record: section ? t(section.singularKey) : t("nav.overview") });
  const profileRole = t(`role.${activeRole}`);
  const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  $("#profile-name").textContent = displayName || t("role.owner");
  $("#profile-role").textContent = profileRole;
  $("#current-user-name").textContent = displayName;
  $("#current-user-role").textContent = profileRole;
  $(".profile .avatar").textContent = initials;
  $(".top-avatar").textContent = initials;
  renderNavigation();
}

function statCard(label, value, icon, tone, foot) {
  return `<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon ${tone}">${icon}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></article>`;
}

function getVehicleAccount(vehicleId) {
  const income = data.trips.filter((item) => item.vehicleId === vehicleId && item.status === "Completed").reduce((sum, item) => sum + numeric(item.income), 0);
  const fuel = data.fuel.filter((item) => item.vehicleId === vehicleId).reduce((sum, item) => sum + numeric(item.cost), 0);
  const tripExpenses = data.trips.filter((item) => item.vehicleId === vehicleId).reduce((sum, item) => sum + numeric(item.totalExpenses), 0);
  const expenses = data.expenses.filter((item) => item.vehicleId === vehicleId && item.category !== "Fuel").reduce((sum, item) => sum + numeric(item.amount), 0) + fuel + tripExpenses;
  const repairs = data.maintenance.filter((item) => item.vehicleId === vehicleId).reduce((sum, item) => sum + numeric(item.cost), 0);
  return { income, expenses: expenses + repairs, net: income - expenses - repairs };
}

function chartMarkup() {
  const isDriver = activeRole === "driver";
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    return localDateString(date);
  });
  const incomeValues = dates.map((date) => isDriver
    ? filteredData("trips").filter((item) => item.date === date).length
    : data.income.filter((item) => item.date === date).reduce((sum, item) => sum + numeric(item.amount), 0));
  const expenseValues = isDriver ? [] : dates.map((date) =>
    data.fuel.filter((item) => item.date === date).reduce((sum, item) => sum + numeric(item.cost), 0) +
    data.expenses.filter((item) => item.date === date && item.category !== "Fuel").reduce((sum, item) => sum + numeric(item.amount), 0) +
    data.maintenance.filter((item) => item.date === date).reduce((sum, item) => sum + numeric(item.cost), 0)
  );
  const maxValue = isDriver ? Math.max(1, ...incomeValues) : Math.max(100, ...incomeValues, ...expenseValues);
  const pointY = (value) => 150 - (value / maxValue) * 112;
  const xs = dates.map((_, index) => 38 + index * 64);
  const incomeYs = incomeValues.map(pointY);
  const expenseYs = expenseValues.map(pointY);
  const pathFor = (ys) => xs.map((x, index) => `${index ? "L" : "M"}${x},${ys[index]}`).join(" ");
  const incomeLine = pathFor(incomeYs);
  const expenseLine = isDriver ? "" : pathFor(expenseYs);
  const area = `${incomeLine} L${xs[xs.length - 1]},162 L${xs[0]},162 Z`;
  const labels = dates.map(shortDateLabel);
  return `<div class="chart-wrap"><svg viewBox="0 0 460 190" role="img" aria-label="${escapeHtml(t(isDriver ? "dashboard.tripsChart" : "dashboard.incomeExpenses"))}">
    <defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#237b60" stop-opacity=".16"/><stop offset="1" stop-color="#237b60" stop-opacity="0"/></linearGradient></defs>
    ${[38, 76, 114, 152].map((y) => `<line x1="30" x2="450" y1="${y}" y2="${y}" class="chart-grid"/>`).join("")}
    <path d="${area}" class="chart-area"/><path d="${incomeLine}" class="chart-line"/>${isDriver ? "" : `<path d="${expenseLine}" class="chart-line chart-expense-line"/>`}
    ${xs.map((x, index) => `<circle cx="${x}" cy="${incomeYs[index]}" r="3" class="chart-point"/>${isDriver ? "" : `<circle cx="${x}" cy="${expenseYs[index]}" r="2.5" class="chart-point expense-point"/>`}<text x="${x}" y="181" text-anchor="middle" class="chart-label">${labels[index]}</text>`).join("")}
  </svg></div>`;
}

function overviewMarkup() {
  const trips = filteredData("trips");
  const vehicles = filteredData("vehicles");
  const isDriver = activeRole === "driver";
  const todayIncome = data.income.filter((item) => item.date === today()).reduce((sum, item) => sum + numeric(item.amount), 0);
  const todayExpenses = data.fuel.filter((item) => item.date === today()).reduce((sum, item) => sum + numeric(item.cost), 0) +
    data.expenses.filter((item) => item.date === today() && item.category !== "Fuel").reduce((sum, item) => sum + numeric(item.amount), 0) +
    data.maintenance.filter((item) => item.date === today()).reduce((sum, item) => sum + numeric(item.cost), 0);
  const openDebts = data.debts.filter((item) => item.status !== "Paid").reduce((sum, item) => sum + numeric(item.balance), 0);
  const activeTrips = trips.filter((item) => item.status === "In progress").length;
  const docAlerts = data.documents.filter((item) => daysUntil(item.expiryDate) <= 30);
  const fleetMarkup = vehicles.length ? vehicles.slice(0, 4).map((item) => {
    const statusClass = item.status === "In service" ? "service" : item.status === "Idle" ? "idle" : "";
    return `<div class="fleet-item"><div class="vehicle-avatar">▣</div><div class="vehicle-copy"><strong>${escapeHtml(item.registration)} <span style="font-weight:400;color:#87958e">· ${escapeHtml(translatedValue(item.vehicleType))}</span></strong><small>${escapeHtml(driverName(item.driverId))} · ${escapeHtml(item.makeModel || translatedValue("Truck"))}</small></div><span class="vehicle-status ${statusClass}">${escapeHtml(translatedValue(item.status))}</span></div>`;
  }).join("") : `<div class="empty-state">${t("dashboard.noVehicles")}</div>`;
  const recent = [...trips].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const tripMarkup = recent.length ? recent.map((item) => `<tr><td>${dateLabel(item.date)}</td><td>${tripRouteLink(item)}</td><td>${escapeHtml(driverName(item.driverId))}</td>${isDriver ? "" : `<td>${money(item.income)}</td>`}<td><span class="status-pill ${item.status === "In progress" ? "warning" : ""}">${escapeHtml(translatedValue(item.status))}</span></td></tr>`).join("") : `<tr><td colspan="${isDriver ? 4 : 5}" class="empty-state">${t("dashboard.noTrips")}</td></tr>`;
  const statMarkup = isDriver
    ? `${statCard(t("dashboard.assignedVehicles"), vehicles.length, "▣", "green", t("dashboard.linkedVehicles"))}
       ${statCard(t("dashboard.tripsToday"), trips.filter((item) => item.date === today()).length, "⇢", "blue", t("dashboard.yourTrips"))}
       ${statCard(t("dashboard.tripsInProgress"), activeTrips, "◷", "amber", t("dashboard.underway"))}
       ${statCard(t("dashboard.completedTrips"), trips.filter((item) => item.status === "Completed").length, "✓", "green", t("dashboard.completedByYou"))}`
    : `${statCard(t("dashboard.incomeToday"), money(todayIncome), "↗", "green", `<span class="stat-trend">●</span> ${t("dashboard.paymentsLogged")}`)}
       ${statCard(t("dashboard.expensesToday"), money(todayExpenses), "↙", "amber", t("dashboard.operatingCosts"))}
       ${statCard(t("dashboard.tripsInProgress"), activeTrips, "⇢", "blue", t("dashboard.tripsInView", { count: trips.length }))}
       ${statCard(t("dashboard.outstandingDebts"), money(openDebts), "◷", "rose", t("dashboard.allCustomers"))}`;
  return `<div class="stats-grid">${statMarkup}</div>
    <div class="dashboard-grid">
      <section class="panel"><div class="panel-heading"><div><h2>${t(isDriver ? "dashboard.tripsChart" : "dashboard.incomeExpenses")}</h2><p>${t(isDriver ? "dashboard.assignedTripsWeek" : "dashboard.fleetPerformance")}</p></div><div class="legend">${isDriver ? `<span><i class="legend-dot"></i>${t("dashboard.trips")}</span>` : `<span><i class="legend-dot"></i>${t("dashboard.income")}</span><span><i class="legend-dot orange"></i>${t("dashboard.expenses")}</span>`}</div></div>${chartMarkup()}</section>
      <section class="panel"><div class="panel-heading"><div><h2>${t("dashboard.fleetStatus")}</h2><p>${t("dashboard.vehiclesInView", { count: vehicles.length })}</p></div><button class="text-link" data-section="vehicles">${t("dashboard.viewAll")}</button></div><div class="fleet-list">${fleetMarkup}</div></section>
    </div>
    <div class="lower-grid">
      <section class="panel"><div class="panel-heading"><div><h2>${t("dashboard.recentTrips")}</h2><p>${t(isDriver ? "dashboard.yourTrips" : "dashboard.latestActivity")}</p></div><button class="text-link" data-section="trips">${t("dashboard.viewAll")}</button></div><div class="table-scroll"><table class="mini-table"><thead><tr><th>${t("column.date")}</th><th>${t("column.route")}</th><th>${t("column.driver")}</th>${isDriver ? "" : `<th>${t("column.fare")}</th>`}<th>${t("column.status")}</th></tr></thead><tbody>${tripMarkup}</tbody></table></div></section>
      <section class="panel"><div class="panel-heading"><div><h2>${t("dashboard.needsAttention")}</h2><p>${t("dashboard.reminders")}</p></div></div><div class="alerts-list">${activeRole === "driver" ? `<div class="empty-state">${t("dashboard.noReminders")}</div>` : docAlerts.length ? docAlerts.slice(0, 3).map((doc) => {
        const remaining = daysUntil(doc.expiryDate);
        const expired = remaining < 0;
        const docName = translatedValue(doc.documentType);
        const summary = expired
          ? t("alert.overdueDays", { vehicle: vehicleName(doc.vehicleId), days: Math.abs(remaining) })
          : t("alert.expiresIn", { vehicle: vehicleName(doc.vehicleId), days: remaining });
        return `<div class="alert-row"><span class="alert-symbol">${expired ? "!" : "◷"}</span><p><strong>${escapeHtml(t(expired ? "alert.expired" : "alert.expiring", { name: docName }))}</strong><br>${escapeHtml(summary)}<small>${dateLabel(doc.expiryDate)}</small></p></div>`;
      }).join("") : `<div class="empty-state">${t("dashboard.allCaughtUp")}</div>`}</div></section>
    </div>`;
}

function formatCell(key, value, item, section) {
  if (["date", "departureDate", "deliveryDate", "dueDate", "expiryDate", "nextDue"].includes(key)) return dateLabel(value);
  if (key === "vehicleId") return vehicleName(value);
  if (key === "driverId") return driverName(value);
  if (key === "driverPhone") return escapeHtml(value || "—");
  if (key === "tripId") {
    const trip = data.trips.find((row) => row.id === value);
    return trip ? `${escapeHtml(trip.reference)} · ${escapeHtml(tripRoute(trip))}` : "—";
  }
  if (["income", "amount", "amountPaid", "balance", "cost", "transportCharge", "totalExpenses", "fuelExpenses", "otherExpenses"].includes(key)) return value === undefined || value === null || value === "" ? "—" : money(value);
  if (key === "distanceKm") return `${numeric(value).toLocaleString(localeCode())} ${t("unit.kilometres")}`;
  if (key === "distanceStatus") return `<span class="status-pill ${value === "verified" ? "" : "warning"}">${escapeHtml(t(`distance.status.${value}`))}</span>`;
  if (key === "documents") return (value || []).length
    ? value.map((file) => `<a class="document-link" href="${escapeHtml(file.downloadUrl)}" target="_blank" rel="noopener">${escapeHtml(file.name)}</a>`).join("")
    : "—";
  if (key === "photo") return item.photoUrl
    ? `<img class="vehicle-photo" src="${escapeHtml(item.photoUrl)}" alt="${escapeHtml(item.registration)}">`
    : `<span class="status-pill ${item.originalPhotoRequested ? "warning" : ""}">${t(item.originalPhotoRequested ? "photo.originalMissing" : "photo.notAdded")}</span>`;
  if (key === "litres") return `${numeric(value).toLocaleString(localeCode())} ${t("unit.litres")}`;
  if (key === "odometer") return value ? `${Number(value).toLocaleString(localeCode())} ${t("unit.kilometres")}` : "—";
  if (key === "accountIncome") return money(getVehicleAccount(item.id).income);
  if (key === "accountCosts") return money(getVehicleAccount(item.id).expenses);
  if (key === "account") return `<span class="cell-strong">${money(getVehicleAccount(item.id).net)}</span>`;
  if (key === "activity" && item.activityKey) return `<span class="cell-strong">${escapeHtml(t(item.activityKey, { record: t(item.entityKey) }))}</span>`;
  if (key === "status" && section === "documents") {
    const remaining = daysUntil(item.expiryDate);
    if (remaining < 0) return `<span class="status-pill danger">${t("value.Expired")}</span>`;
    if (remaining <= 30) return `<span class="status-pill warning">${t("table.expiresInDays", { days: remaining })}</span>`;
  }
  if (key === "registration" || key === "name" || key === "activity") return `<span class="cell-strong">${escapeHtml(value || "—")}</span>`;
  if (key === "status") {
    const bad = ["Expired", "Overdue", "Inactive", "Cancelled"].includes(value);
    const warning = ["In service", "Idle", "On leave", "Outstanding", "Partially paid", "Scheduled", "In progress", "Renewal in progress"].includes(value);
    return `<span class="status-pill ${bad ? "danger" : warning ? "warning" : ""}">${escapeHtml(translatedValue(value))}</span>`;
  }
  if (key === "route") return section === "trips" ? tripRouteLink(item) : `<span class="trip-route"><span class="route-dot"></span>${escapeHtml(value || "—")}</span>`;
  if (key === "cargoType") return `<span>${escapeHtml(t(`cargo.${value}`))}</span>`;
  if (["vehicleType", "category", "serviceType", "documentType", "method"].includes(key)) return `<span>${escapeHtml(translatedValue(value))}</span>`;
  return escapeHtml(value || "—");
}

function tableRowMarkup(section, item, columns, canEdit) {
  const actions = canEdit ? `<td><div class="row-actions">${["vehicles", "drivers"].includes(section) ? `<button class="row-action" data-history="${section}:${item.id}">${t("table.history")}</button>` : ""}<button class="row-action" data-edit="${section}:${item.id}">${t("table.edit")}</button><button class="row-action delete" data-delete="${section}:${item.id}">${t("table.delete")}</button></div></td>` : "";
  return `<tr>${columns.map(([key]) => `<td>${formatCell(key, item[key], item, section)}</td>`).join("")}${actions}</tr>`;
}

function renderTable(section) {
  const info = sectionInfo[section];
  const rows = filteredData(section);
  const canEdit = activeRole !== "driver";
  const columns = visibleColumns(section);
  const header = columns.map(([, labelKey]) => `<th>${t(labelKey)}</th>`).join("");
  const body = rows.map((item) => tableRowMarkup(section, item, columns, canEdit)).join("");
  const colSpan = columns.length + (canEdit ? 1 : 0);
  const emptyRow = `<tr><td colspan="${colSpan}" class="empty-state">${t("table.empty")}</td></tr>`;
  const options = section === "vehicles" ? `<select class="filter-select" id="status-filter" aria-label="${t("field.status")}"><option value="">${t("table.allStatuses")}</option><option value="Active">${t("value.Active")}</option><option value="In service">${t("value.In service")}</option><option value="Idle">${t("value.Idle")}</option></select>` : "";
  const title = t(info.titleKey);
  return `<section class="table-panel"><div class="section-heading"><div><h2>${title}</h2><p>${t(info.subtitleKey)}</p></div><div class="section-tools"><label class="search-box"><span>⌕</span><input id="table-search" type="search" placeholder="${t("table.search", { section: title.toLocaleLowerCase(localeCode()) })}" aria-label="${t("table.search", { section: title.toLocaleLowerCase(localeCode()) })}"></label>${options}</div></div><div class="table-scroll"><table class="data-table"><thead><tr>${header}${canEdit ? `<th>${t("column.actions")}</th>` : ""}</tr></thead><tbody id="table-body">${body || emptyRow}</tbody></table></div><div class="table-footer"><span id="row-count">${rowCountLabel(rows.length)}</span><span>${t(canEdit ? "table.actionHint" : "table.driverReadOnly")}</span></div></section>`;
}

function visibleColumns(section) {
  const columns = sectionInfo[section].columns;
  const hiddenDriverColumns = new Set([
    "income", "amount", "cost", "balance", "accountIncome", "accountCosts", "account",
    "customer", "transportCharge", "amountPaid", "totalExpenses", "fuelExpenses", "otherExpenses", "documents"
  ]);
  return activeRole === "driver" ? columns.filter(([key]) => !hiddenDriverColumns.has(key)) : columns;
}

function rowCountLabel(count) {
  return count === 1 ? t("table.showingOne") : t("table.showingMany", { count });
}

function reportSelectOptions(options, value, labelFn) {
  return options.map((option) => `<option value="${escapeHtml(option.value)}" ${value === option.value ? "selected" : ""}>${escapeHtml(labelFn(option))}</option>`).join("");
}

function reportsMarkup() {
  const vehicles = data.vehicles.map((item) => ({ value: item.id, label: item.registration }));
  const drivers = data.drivers.map((item) => ({ value: item.id, label: item.name }));
  const counties = data.counties.map((item) => ({ value: item.code, label: countyName(item.code) }));
  const statuses = ["Pending", "Assigned", "In progress", "Delivered", "Completed", "Cancelled"].map((item) => ({ value: item, label: translatedValue(item) }));
  const cargo = CARGO_TYPES.map((item) => ({ value: item, label: t(`cargo.${item}`) }));
  return `<section class="table-panel reports-panel">
    <form class="report-filters" id="report-filter-form">
      <label class="form-field"><span>${t("report.vehicle")}</span><select name="vehicleId"><option value="">${t("table.all")}</option>${reportSelectOptions(vehicles, reportFilters.vehicleId, (item) => item.label)}</select></label>
      <label class="form-field"><span>${t("report.driver")}</span><select name="driverId"><option value="">${t("table.all")}</option>${reportSelectOptions(drivers, reportFilters.driverId, (item) => item.label)}</select></label>
      <label class="form-field"><span>${t("report.pickupCounty")}</span><select name="pickupCounty"><option value="">${t("table.all")}</option>${reportSelectOptions(counties, reportFilters.pickupCounty, (item) => item.label)}</select></label>
      <label class="form-field"><span>${t("report.destinationCounty")}</span><select name="destinationCounty"><option value="">${t("table.all")}</option>${reportSelectOptions(counties, reportFilters.destinationCounty, (item) => item.label)}</select></label>
      <label class="form-field"><span>${t("report.cargo")}</span><select name="cargoType"><option value="">${t("table.all")}</option>${reportSelectOptions(cargo, reportFilters.cargoType, (item) => item.label)}</select></label>
      <label class="form-field"><span>${t("report.status")}</span><select name="status"><option value="">${t("table.all")}</option>${reportSelectOptions(statuses, reportFilters.status, (item) => item.label)}</select></label>
      <label class="form-field"><span>${t("report.from")}</span><input type="date" name="from" value="${escapeHtml(reportFilters.from)}"></label>
      <label class="form-field"><span>${t("report.to")}</span><input type="date" name="to" value="${escapeHtml(reportFilters.to)}"></label>
      <div class="report-actions"><button class="button button-primary" type="submit">${t("report.apply")}</button><button class="button button-quiet" type="reset" data-reset-report>${t("report.reset")}</button></div>
    </form>
    <div class="report-toolbar"><span>${t("report.resultsHelp")}</span><div><button class="button button-quiet" type="button" data-export-csv>${t("report.exportCsv")}</button><button class="button button-quiet" type="button" data-print-report>${t("report.print")}</button></div></div>
    <div id="report-results" aria-live="polite">${reportResultsMarkup()}</div>
  </section>`;
}

function reportResultsMarkup() {
  if (!reportResults) return `<div class="empty-state">${t("report.loading")}</div>`;
  const metric = reportResults.metrics;
  const cards = [
    [t("report.tripCount"), Number(metric.tripCount).toLocaleString(localeCode())],
    [t("report.totalKilometres"), `${Number(metric.totalKilometres).toLocaleString(localeCode())} ${t("unit.kilometres")}`],
    [t("report.totalRevenue"), money(metric.totalRevenue)],
    [t("report.totalExpenses"), money(metric.totalExpenses)],
    [t("report.outstandingBalance"), money(metric.outstandingBalance)]
  ].map(([label, value]) => `<article class="report-metric"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></article>`).join("");
  const trips = reportResults.trips;
  const rows = trips.map((trip) => `<tr>
    <td>${escapeHtml(trip.reference)}</td><td>${dateLabel(trip.departureDate)}</td>
    <td>${escapeHtml(tripRoute(trip))}</td><td>${escapeHtml(trip.registration)}</td><td>${escapeHtml(trip.driverName)}</td>
    <td>${Number(trip.distanceKm).toLocaleString(localeCode())} ${t("unit.kilometres")} <span class="cell-sub">${escapeHtml(t(`distance.status.${trip.distanceStatus}`))}</span></td>
    <td>${escapeHtml(t(`cargo.${trip.cargoType}`))}</td><td>${money(trip.transportCharge)}</td>
    <td>${money(trip.totalExpenses)}</td><td>${money(trip.balance)}</td>
    <td><span class="status-pill">${escapeHtml(translatedValue(trip.status))}</span></td>
  </tr>`).join("");
  return `<div class="report-metrics">${cards}</div><div class="table-scroll"><table class="data-table report-table"><thead><tr>
    <th>${t("column.tripReference")}</th><th>${t("column.date")}</th><th>${t("column.route")}</th><th>${t("column.vehicle")}</th><th>${t("column.driver")}</th><th>${t("column.distance")}</th><th>${t("column.cargo")}</th><th>${t("column.fare")}</th><th>${t("column.tripExpenses")}</th><th>${t("column.balanceDue")}</th><th>${t("column.status")}</th>
  </tr></thead><tbody>${rows || `<tr><td class="empty-state" colspan="11">${t("report.noTrips")}</td></tr>`}</tbody></table></div>`;
}

async function loadReportResults() {
  const requestId = ++reportRequestId;
  const params = new URLSearchParams(Object.entries(reportFilters).filter(([, value]) => Boolean(value)));
  try {
    const result = await apiRequest(`/api/reports/trips?${params.toString()}`);
    if (requestId !== reportRequestId || activeSection !== "reports") return;
    reportResults = result;
    const root = $("#report-results");
    if (root) root.innerHTML = reportResultsMarkup();
  } catch (error) {
    console.error("Could not load trip report.", error);
    if (requestId === reportRequestId) {
      const root = $("#report-results");
      if (root) root.innerHTML = `<div class="empty-state">${t(apiErrorKey(error))}</div>`;
    }
  }
}

function readReportFilters(form) {
  const formData = new FormData(form);
  reportFilters = Object.fromEntries(formData.entries());
}

function exportTripReport() {
  if (!reportResults) return;
  const headers = [
    t("column.tripReference"), t("column.date"), t("column.route"), t("column.vehicle"), t("column.driver"),
    t("column.distance"), t("column.distanceStatus"), t("column.cargo"), t("column.fare"), t("column.amountPaid"),
    t("column.balanceDue"), t("column.tripExpenses"), t("column.status")
  ];
  const rows = reportResults.trips.map((trip) => [
    trip.reference, dateLabel(trip.departureDate), tripRoute(trip), trip.registration, trip.driverName,
    trip.distanceKm, t(`distance.status.${trip.distanceStatus}`), t(`cargo.${trip.cargoType}`), trip.transportCharge,
    trip.amountPaid, trip.balance, trip.totalExpenses, translatedValue(trip.status)
  ]);
  const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  link.download = `giirgiir-trip-report-${today()}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function render() {
  applyStaticTranslations();
  setHeader();
  if (dataLoadFailed) {
    $("#view-root").innerHTML = `<section class="table-panel connection-error"><h2>${t("api.title")}</h2><p>${t("api.connectionFailed")}</p><button class="button button-primary" data-retry>${t("api.retry")}</button></section>`;
    refreshOpenFormLanguage();
    return;
  }
  if (activeSection === "reports") {
    $("#view-root").innerHTML = reportsMarkup();
    loadReportResults();
    refreshOpenFormLanguage();
    return;
  }
  $("#view-root").innerHTML = activeSection === "overview" ? overviewMarkup() : renderTable(activeSection);
  refreshOpenFormLanguage();
}

function showToast(key, variables = {}) {
  lastToast = { key, variables };
  const toast = $("#toast");
  toast.textContent = t(key, variables);
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function fieldControl(field, currentValue = "", item = null) {
  const id = `field-${field.key}`;
  const required = field.required ? 'required aria-required="true"' : "";
  let control;
  if (field.type === "select" || field.type === "reference" || field.type === "county" || field.type === "cargo") {
    let options = field.options || [];
    if (field.type === "reference") {
      options = (data[field.ref] || []).map((item) => ({
        value: item.id,
        label: field.ref === "vehicles" ? item.registration : field.ref === "drivers" ? item.name : item.reference
      }));
      control = `<select id="${id}" name="${field.key}" ${required}><option value="" data-i18n="${field.emptyKey || "dialog.select"}">${t(field.emptyKey || "dialog.select")}</option>${options.map((option) => `<option value="${escapeHtml(option.value)}" ${currentValue === option.value ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}</select>`;
    } else if (field.type === "county") {
      control = `<select id="${id}" name="${field.key}" ${required}><option value="" data-i18n="dialog.select">${t("dialog.select")}</option>${data.counties.map((county) => `<option value="${escapeHtml(county.code)}" data-county-code="${escapeHtml(county.code)}" ${currentValue === county.code ? "selected" : ""}>${escapeHtml(countyName(county.code))}</option>`).join("")}</select>`;
    } else if (field.type === "cargo") {
      control = `<select id="${id}" name="${field.key}" ${required}><option value="" data-i18n="dialog.select">${t("dialog.select")}</option>${CARGO_TYPES.map((option) => `<option value="${option}" data-cargo-code="${option}" ${currentValue === option ? "selected" : ""}>${t(`cargo.${option}`)}</option>`).join("")}</select>`;
    } else {
      control = `<select id="${id}" name="${field.key}" ${required}>${options.map((option) => `<option value="${escapeHtml(option)}" data-value-key="${escapeHtml(field.optionPrefix ? `${field.optionPrefix}.${option}` : `value.${option}`)}" ${currentValue === option ? "selected" : ""}>${field.optionPrefix ? t(`${field.optionPrefix}.${option}`) : escapeHtml(translatedValue(option))}</option>`).join("")}</select>`;
    }
  } else if (field.type === "readonly") {
    control = `<input id="${id}" name="${field.key}" type="text" value="${escapeHtml(currentValue || "")}" readonly aria-readonly="true">`;
  } else if (field.type === "distance") {
    control = `<div class="distance-control"><input id="${id}" name="${field.key}" type="number" min="0" step="any" value="${escapeHtml(currentValue)}" ${required}><button class="button button-quiet" type="button" data-calculate-distance data-i18n="distance.calculate">${t("distance.calculate")}</button><input type="hidden" name="distanceSource" value="${escapeHtml(item?.distanceSource || "")}"></div><small class="field-help" id="distance-message">${t(distanceMessageKey, distanceMessageVariables)}</small>`;
  } else if (field.type === "file") {
    const multiple = field.multiple ? "multiple" : "";
    const uploadHelp = field.key === "photo" && item?.hasPhoto ? "photo.protected"
      : field.key === "photo" && item?.originalPhotoRequested ? "photo.originalMissing" : field.helpKey;
    const disabled = field.key === "photo" && item?.hasPhoto ? "disabled" : "";
    control = `<input id="${id}" name="${field.key}" type="file" accept="${field.accept}" ${multiple} ${disabled}><small class="field-help" data-i18n="${uploadHelp}">${t(uploadHelp)}</small>${field.key === "documents" && item?.documents?.length ? `<small class="field-help">${t("trip.existingDocuments", { count: item.documents.length })}</small>` : ""}`;
  } else if (field.type === "textarea") {
    control = `<textarea id="${id}" name="${field.key}" ${required}>${escapeHtml(currentValue)}</textarea>`;
  } else {
    const inputType = field.type || "text";
    const min = inputType === "number" ? 'min="0" step="any"' : "";
    control = `<input id="${id}" name="${field.key}" type="${inputType}" value="${escapeHtml(currentValue)}" ${min} ${required}>`;
  }
  return `<div class="form-field ${["textarea", "file", "distance"].includes(field.type) ? "full" : ""}"><label for="${id}" data-i18n="${field.labelKey}" data-field-required="${field.required ? "true" : "false"}">${t(field.labelKey)}${field.required ? " *" : ""}</label>${control}</div>`;
}

function openForm(section, item = null) {
  if (activeRole === "driver" || !fields[section]) return;
  editingId = item?.id || null;
  const definition = fields[section];
  const singular = t(sectionInfo[section].singularKey);
  $("#dialog-eyebrow").textContent = editingId ? t("dialog.editRecord") : t("dialog.newRecord", { record: singular }).toLocaleUpperCase(localeCode());
  $("#dialog-title").textContent = t(editingId ? "dialog.editNamedRecord" : "dialog.addRecord", { record: singular });
  distanceMessageKey = item?.distanceStatus === "verified"
    ? item.distanceSource === "google_routes" ? "distance.verified" : "distance.managerVerified"
    : item?.distanceStatus === "estimated" ? "distance.estimatedSaved" : manualDistanceMessageKey();
  distanceMessageVariables = item?.distanceStatus === "verified" && item.distanceSource === "google_routes" ? { provider: "Google Routes" } : {};
  $("#form-fields").innerHTML = definition.map((field) => fieldControl(field, item?.[field.key] ?? (field.type === "date" ? today() : ""), item)).join("");
  formErrorState = null;
  $("#form-error").textContent = "";
  $("#record-form").dataset.section = section;
  $("#record-dialog").showModal();
}

function showFormError(key, variables = {}) {
  formErrorState = { key, variables };
  $("#form-error").textContent = t(key, variables);
}

async function filePayload(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  const extension = file.name.split(".").pop().toLowerCase();
  const fallbackTypes = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };
  return { name: file.name, contentType: file.type || fallbackTypes[extension] || "", data: btoa(binary) };
}

async function saveRecord(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const section = form.dataset.section;
  if (activeRole === "driver" || !section) return;
  for (const field of fields[section]) {
    const control = form.elements.namedItem(field.key);
    if (field.type === "file") continue;
    const value = control?.value ?? "";
    if (field.required && !value.trim()) {
      showFormError("validation.required", { field: t(field.labelKey) });
      control?.focus();
      return;
    }
    if (["number", "distance"].includes(field.type) && value !== "" && Number(value) < 0) {
      showFormError("validation.nonNegative", { field: t(field.labelKey) });
      control?.focus();
      return;
    }
  }
  const record = {};
  for (const field of fields[section]) {
    const control = form.elements.namedItem(field.key);
    if (field.type === "file") {
      const files = Array.from(control.files || []);
      if (files.length) {
        const payloads = await Promise.all(files.map(filePayload));
        record[field.key === "photo" ? "photo" : "documents"] = field.multiple ? payloads : payloads[0];
      }
      continue;
    }
    const value = control?.value ?? "";
    if (field.type === "number" || field.type === "distance") record[field.key] = value === "" ? null : Number(value);
    else record[field.key] = value;
  }
  if (section === "trips") record.distanceSource = form.elements.namedItem("distanceSource")?.value || "";
  if (section === "debts" && numeric(record.balance) > numeric(record.amount)) {
    showFormError("validation.debtBalance");
    return;
  }
  const wasEditing = Boolean(editingId);
  const url = `/api/${section}${editingId ? `/${encodeURIComponent(editingId)}` : ""}`;
  const saveButton = form.querySelector('[type="submit"]');
  saveButton.disabled = true;
  try {
    await apiRequest(url, { method: editingId ? "PUT" : "POST", body: JSON.stringify(record) });
    if (!await loadAppData()) throw Object.assign(new Error("Saved data could not be refreshed."), { code: "REFRESH_FAILED" });
    $("#record-dialog").close();
    showToast(wasEditing ? "toast.updated" : "toast.added");
  } catch (error) {
    console.error("Could not save record.", error);
    showFormError(error.code === "REFRESH_FAILED" ? "api.refreshFailed" : apiErrorKey(error));
  } finally {
    saveButton.disabled = false;
  }
}

async function deleteRecord(section, id) {
  const record = data[section]?.find((item) => item.id === id);
  if (!record || activeRole === "driver") return;
  const label = record.registration || record.name || record.reference || record.description || (record.documentType ? translatedValue(record.documentType) : "") || t(sectionInfo[section].singularKey);
  if (!window.confirm(t("confirm.delete", { label }))) return;
  try {
    await apiRequest(`/api/${section}/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!await loadAppData()) throw Object.assign(new Error("Deleted data could not be refreshed."), { code: "REFRESH_FAILED" });
    showToast("toast.deleted");
  } catch (error) {
    console.error("Could not delete record.", error);
    showToast(error.code === "REFRESH_FAILED" ? "api.refreshFailed" : apiErrorKey(error));
  }
}

function matchesSearch(item, query, section) {
  if (!query) return true;
  const derived = [
    vehicleName(item.vehicleId),
    driverName(item.driverId),
    data.trips.find((trip) => trip.id === item.tripId) ? tripRoute(data.trips.find((trip) => trip.id === item.tripId)) : "",
    ...Object.values(item).map((value) => getTranslation(currentLanguage, `value.${value}`) || "")
  ];
  const value = Object.values(item).concat(derived).join(" ").toLowerCase();
  return value.includes(query.toLowerCase());
}

let openHistoryState = null;

function historyMarkup(section, result) {
  const isVehicle = section === "vehicles";
  const assignments = result.assignments.map((item) => `<tr><td>${escapeHtml(isVehicle ? item.driverName : item.registration)}</td><td>${escapeHtml(isVehicle ? item.driverPhone || "—" : translatedValue(item.vehicleType))}</td><td>${dateLabel(item.startedAt?.slice(0, 10))}</td><td>${item.endedAt ? dateLabel(item.endedAt.slice(0, 10)) : `<span class="status-pill">${t("history.current")}</span>`}</td></tr>`).join("");
  const trips = result.trips.map((trip) => `<tr><td>${escapeHtml(trip.reference)}</td><td>${dateLabel(trip.departureDate)}</td><td>${escapeHtml(tripRoute(trip))}</td><td>${Number(trip.distanceKm).toLocaleString(localeCode())} ${t("unit.kilometres")}</td><td>${escapeHtml(t(`cargo.${trip.cargoType}`))}</td><td>${money(trip.transportCharge)}</td><td>${money(trip.amountPaid)}</td><td>${money(trip.totalExpenses)}</td><td>${money(trip.profit)}</td></tr>`).join("");
  const current = isVehicle ? result.currentDriver : result.currentVehicle;
  const currentInfo = isVehicle
    ? current ? `${current.driverName} · ${current.driverPhone || t("history.phoneNotProvided")}` : t("dialog.unassigned")
    : current ? `${current.registration} · ${translatedValue(current.vehicleType)}` : t("dialog.unassigned");
  const title = isVehicle ? result.vehicle.registration : result.driver.name;
  const metrics = !isVehicle   ? `<div class="history-metrics"><span>${t("history.totalKilometres")}</span><strong>${Number(result.totalKilometres).toLocaleString(localeCode())} ${t("unit.kilometres")}</strong><span>${t("history.countiesTravelled")}</span><strong>${escapeHtml(result.countiesTravelled.map((item) => countyName(item.code)).join(", ") || "—")}</strong></div>` : "";
  const allowances = !isVehicle && result.allowances.length ? `<h3>${t("history.allowances")}</h3><div class="table-scroll"><table class="data-table"><thead><tr><th>${t("column.date")}</th><th>${t("column.amount")}</th><th>${t("column.details")}</th></tr></thead><tbody>${result.allowances.map((item) => `<tr><td>${dateLabel(item.date)}</td><td>${money(item.amount)}</td><td>${escapeHtml(item.notes || "—")}</td></tr>`).join("")}</tbody></table></div>` : "";
  return `<div class="history-summary"><span>${t(isVehicle ? "history.currentDriver" : "history.currentVehicle")}</span><strong>${escapeHtml(currentInfo)}</strong>${metrics}</div>
    <h3>${t("history.assignments")}</h3><div class="table-scroll"><table class="data-table"><thead><tr><th>${t(isVehicle ? "column.driver" : "column.vehicle")}</th><th>${t(isVehicle ? "column.phone" : "column.vehicleType")}</th><th>${t("history.assignedFrom")}</th><th>${t("history.assignedUntil")}</th></tr></thead><tbody>${assignments || `<tr><td class="empty-state" colspan="4">${t("history.noAssignments")}</td></tr>`}</tbody></table></div>
    <h3>${t("history.trips")}</h3><div class="table-scroll"><table class="data-table"><thead><tr><th>${t("column.tripReference")}</th><th>${t("column.date")}</th><th>${t("column.route")}</th><th>${t("column.distance")}</th><th>${t("column.cargo")}</th><th>${t("column.fare")}</th><th>${t("column.amountPaid")}</th><th>${t("column.tripExpenses")}</th><th>${t("history.netResult")}</th></tr></thead><tbody>${trips || `<tr><td class="empty-state" colspan="9">${t("history.noTrips")}</td></tr>`}</tbody></table></div>${allowances}`;
}

function renderHistoryDialog() {
  if (!openHistoryState) return;
  const { section, result } = openHistoryState;
  $("#history-title").textContent = section === "vehicles" ? result.vehicle.registration : result.driver.name;
  $("#history-subtitle").textContent = t(section === "vehicles" ? "history.vehicleSubtitle" : "history.driverSubtitle");
  $("#history-dialog-body").innerHTML = historyMarkup(section, result);
}

async function openHistory(section, id) {
  const dialog = $("#history-dialog");
  $("#history-title").textContent = t("history.loading");
  $("#history-subtitle").textContent = "";
  $("#history-dialog-body").innerHTML = `<p class="empty-state">${t("history.loading")}</p>`;
  dialog.showModal();
  try {
    const result = await apiRequest(`/api/${section}/${encodeURIComponent(id)}/history`);
    openHistoryState = { section, result };
    renderHistoryDialog();
  } catch (error) {
    console.error("Could not load profile history.", error);
    $("#history-dialog-body").innerHTML = `<p class="form-error">${t(apiErrorKey(error))}</p>`;
  }
}

async function calculateDistance(button) {
  const form = $("#record-form");
  const pickupLocation = form.elements.namedItem("pickupLocation").value.trim();
  const destinationLocation = form.elements.namedItem("destinationLocation").value.trim();
  const pickupCounty = form.elements.namedItem("pickupCounty").value;
  const destinationCounty = form.elements.namedItem("destinationCounty").value;
  if (!pickupLocation || !destinationLocation || !pickupCounty || !destinationCounty) {
    showFormError("validation.routeLocationsRequired");
    return;
  }
  button.disabled = true;
  distanceMessageKey = "distance.calculating";
  $("#distance-message").textContent = t(distanceMessageKey);
  try {
    const result = await apiRequest("/api/routing/distance", {
      method: "POST",
      body: JSON.stringify({ pickupLocation, pickupCounty, destinationLocation, destinationCounty })
    });
    form.elements.namedItem("distanceKm").value = result.distanceKm;
    form.elements.namedItem("distanceStatus").value = result.distanceStatus;
    form.elements.namedItem("distanceSource").value = result.distanceSource;
    distanceMessageKey = "distance.verified";
    distanceMessageVariables = { provider: "Google Routes" };
    $("#distance-message").textContent = t(distanceMessageKey, distanceMessageVariables);
    $("#form-error").textContent = "";
    formErrorState = null;
  } catch (error) {
    console.error("Could not calculate road distance.", error);
    distanceMessageKey = apiErrorKey(error);
    distanceMessageVariables = {};
    $("#distance-message").textContent = t(distanceMessageKey);
  } finally {
    button.disabled = false;
  }
}

$("#primary-nav").addEventListener("click", (event) => {
  const button = event.target.closest("[data-section]");
  if (!button) return;
  activeSection = button.dataset.section;
  render();
});

$("#view-root").addEventListener("click", (event) => {
  if (event.target.closest("[data-retry]")) {
    loadAppData();
    return;
  }
  const historyButton = event.target.closest("[data-history]");
  if (historyButton) {
    const [section, id] = historyButton.dataset.history.split(":");
    openHistory(section, id);
    return;
  }
  if (event.target.closest("[data-calculate-distance]")) {
    calculateDistance(event.target.closest("[data-calculate-distance]"));
    return;
  }
  if (event.target.closest("[data-export-csv]")) {
    exportTripReport();
    return;
  }
  if (event.target.closest("[data-print-report]")) {
    window.print();
    return;
  }
  if (event.target.closest("[data-reset-report]")) {
    event.preventDefault();
    reportFilters = { vehicleId: "", driverId: "", pickupCounty: "", destinationCounty: "", cargoType: "", from: "", to: "", status: "" };
    reportResults = null;
    render();
    return;
  }
  const sectionButton = event.target.closest("[data-section]");
  if (sectionButton) {
    activeSection = sectionButton.dataset.section;
    render();
    return;
  }
  const editButton = event.target.closest("[data-edit]");
  if (editButton) {
    const [section, id] = editButton.dataset.edit.split(":");
    openForm(section, data[section].find((item) => item.id === id));
    return;
  }
  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) {
    const [section, id] = deleteButton.dataset.delete.split(":");
    deleteRecord(section, id);
  }
});

$("#view-root").addEventListener("input", (event) => {
  if (event.target.id !== "table-search") return;
  const query = event.target.value.trim();
  const section = activeSection;
  const status = $("#status-filter")?.value || "";
  const rows = filteredData(section).filter((item) => (!status || item.status === status) && matchesSearch(item, query, section));
  const columns = visibleColumns(section);
  const body = rows.map((item) => tableRowMarkup(section, item, columns, activeRole !== "driver")).join("");
  const span = columns.length + (activeRole !== "driver" ? 1 : 0);
  $("#table-body").innerHTML = body || `<tr><td colspan="${span}" class="empty-state">${t("table.noMatch")}</td></tr>`;
  $("#row-count").textContent = rowCountLabel(rows.length);
});

$("#view-root").addEventListener("change", (event) => {
  if (event.target.id !== "status-filter") return;
  const status = event.target.value;
  const rows = filteredData("vehicles").filter((item) => (!status || item.status === status) && matchesSearch(item, $("#table-search").value.trim(), "vehicles"));
  const body = rows.map((item) => tableRowMarkup("vehicles", item, sectionInfo.vehicles.columns, true)).join("");
  $("#table-body").innerHTML = body || `<tr><td colspan="${sectionInfo.vehicles.columns.length + 1}" class="empty-state">${t("table.noMatchingVehicles")}</td></tr>`;
  $("#row-count").textContent = rowCountLabel(rows.length);
});

$("#view-root").addEventListener("submit", (event) => {
  if (event.target.id !== "report-filter-form") return;
  event.preventDefault();
  readReportFilters(event.target);
  reportResults = null;
  const root = $("#report-results");
  if (root) root.innerHTML = reportResultsMarkup();
  loadReportResults();
});

$("#record-form").addEventListener("input", (event) => {
  if ($("#record-form").dataset.section !== "trips") return;
  if (["pickupLocation", "destinationLocation"].includes(event.target.name)) {
    markDistanceManual();
    return;
  }
  if (event.target.name !== "distanceKm") return;
  markDistanceManual();
});

function markDistanceManual() {
  $("#record-form").elements.namedItem("distanceStatus").value = "manual";
  $("#record-form").elements.namedItem("distanceSource").value = "";
  distanceMessageKey = manualDistanceMessageKey();
  distanceMessageVariables = {};
  $("#distance-message").textContent = t(distanceMessageKey);
}

$("#record-form").addEventListener("change", (event) => {
  if ($("#record-form").dataset.section !== "trips") return;
  if (["pickupCounty", "destinationCounty"].includes(event.target.name)) {
    markDistanceManual();
    return;
  }
  if (event.target.name === "vehicleId") {
    const vehicle = data.vehicles.find((item) => item.id === event.target.value);
    if (vehicle?.driverId) $("#record-form").elements.namedItem("driverId").value = vehicle.driverId;
  }
  if (["vehicleId", "driverId"].includes(event.target.name)) {
    const driver = data.drivers.find((item) => item.id === $("#record-form").elements.namedItem("driverId").value);
    $("#record-form").elements.namedItem("driverPhone").value = driver?.phone || "";
  }
  if (event.target.name === "distanceStatus") {
    const sources = { manual: "", estimated: "manager_estimate", verified: "manager_verified" };
    $("#record-form").elements.namedItem("distanceSource").value = sources[event.target.value];
    distanceMessageKey = event.target.value === "verified" ? "distance.managerVerified"
      : event.target.value === "estimated" ? "distance.estimatedSaved" : manualDistanceMessageKey();
    distanceMessageVariables = {};
    $("#distance-message").textContent = t(distanceMessageKey);
  }
});

$("#add-record").addEventListener("click", () => openForm(activeSection));
$("#record-form").addEventListener("submit", saveRecord);
document.querySelectorAll("#record-dialog .close-dialog").forEach((button) => button.addEventListener("click", () => $("#record-dialog").close()));
document.querySelectorAll(".close-history-dialog").forEach((button) => button.addEventListener("click", () => {
  $("#history-dialog").close();
  openHistoryState = null;
}));

function changeLanguage(language) {
  if (!LANGUAGE_CODES.includes(language) || language === currentLanguage) return;
  currentLanguage = language;
  let preferenceSaveFailed = false;
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, currentLanguage);
  } catch (error) {
    preferenceSaveFailed = true;
    console.error("Could not save the language preference.", error);
  }

  if (authUser) {
    render();
    if ($("#history-dialog").open) renderHistoryDialog();
    if ($("#account-dialog").open && authUser.role === "owner") {
      fillAvailableDriverAccounts();
      renderManagedUsers();
    }
  } else {
    applyStaticTranslations();
  }
  if (loginErrorKey) $("#login-error").textContent = t(loginErrorKey);
  document.querySelectorAll("[data-translation-key]").forEach((element) => {
    element.textContent = element.dataset.translationKey ? t(element.dataset.translationKey) : "";
  });
  if (preferenceSaveFailed) showToast("toast.languageSaveFailed");
  else if (lastToast && $("#toast").classList.contains("show")) showToast(lastToast.key, lastToast.variables);
}

function refreshOpenFormLanguage() {
  const dialog = $("#record-dialog");
  if (!dialog?.open) return;
  const form = $("#record-form");
  const section = form.dataset.section;
  if (!fields[section]) return;
  const singular = t(sectionInfo[section].singularKey);
  $("#dialog-eyebrow").textContent = editingId ? t("dialog.editRecord") : t("dialog.newRecord", { record: singular }).toLocaleUpperCase(localeCode());
  $("#dialog-title").textContent = t(editingId ? "dialog.editNamedRecord" : "dialog.addRecord", { record: singular });
  form.querySelectorAll("label[data-i18n]").forEach((label) => {
    label.textContent = `${t(label.dataset.i18n)}${label.dataset.fieldRequired === "true" ? " *" : ""}`;
  });
  form.querySelectorAll("[data-value-key]").forEach((option) => { option.textContent = t(option.dataset.valueKey); });
  form.querySelectorAll("[data-county-code]").forEach((option) => { option.textContent = countyName(option.dataset.countyCode); });
  form.querySelectorAll("[data-cargo-code]").forEach((option) => { option.textContent = t(`cargo.${option.dataset.cargoCode}`); });
  form.querySelectorAll("[data-i18n]:not(label):not(option)").forEach((element) => { element.textContent = t(element.dataset.i18n); });
  if ($("#distance-message")) $("#distance-message").textContent = t(distanceMessageKey, distanceMessageVariables);
  if (formErrorState) $("#form-error").textContent = t(formErrorState.key, formErrorState.variables);
}

function setAuthError(selector, key = "") {
  const element = $(selector);
  element.dataset.translationKey = key;
  element.textContent = key ? t(key) : "";
}

function renderManagedUsers() {
  const root = $("#managed-users");
  if (!managedUsers.length) {
    root.innerHTML = `<p class="empty-state">${t("auth.noAccounts")}</p>`;
    return;
  }
  root.innerHTML = `<div class="table-scroll"><table class="data-table managed-users-table">
    <thead><tr><th>${t("auth.displayName")}</th><th>${t("auth.username")}</th><th>${t("auth.role")}</th><th>${t("column.status")}</th><th>${t("column.actions")}</th></tr></thead>
    <tbody>${managedUsers.map((user) => `<tr>
      <td>${escapeHtml(user.displayName)}${user.driverName ? `<small class="cell-sub">${escapeHtml(user.driverName)}</small>` : ""}</td>
      <td>${escapeHtml(user.username)}</td>
      <td>${t(`role.${user.role}`)}</td>
      <td>${t(user.active ? "auth.active" : "auth.inactive")}</td>
      <td><div class="row-actions">
        <button class="row-action" type="button" data-user-status="${escapeHtml(user.id)}" data-active="${user.active}">${t(user.active ? "auth.deactivate" : "auth.activate")}</button>
        ${user.id === authUser.id ? "" : `<button class="row-action" type="button" data-user-reset="${escapeHtml(user.id)}">${t("auth.resetPassword")}</button>`}
      </div>
      ${user.id === authUser.id ? "" : `<form class="user-reset-form is-hidden" data-reset-form="${escapeHtml(user.id)}"><input name="password" type="password" minlength="12" maxlength="128" autocomplete="new-password" placeholder="${escapeHtml(t("auth.newResetPassword"))}" aria-label="${escapeHtml(t("auth.newResetPassword"))}" required><button class="button button-quiet" type="submit">${t("auth.savePassword")}</button></form>`}</td>
    </tr>`).join("")}</tbody>
  </table></div>`;
}

function updateDriverAccountField() {
  const isDriver = $("#user-role").value === "driver";
  const field = $("#user-driver-field");
  const select = $("#user-driver");
  field.classList.toggle("is-hidden", !isDriver);
  select.disabled = !isDriver;
  select.required = isDriver;
}

function fillAvailableDriverAccounts() {
  const linkedDriverIds = new Set(managedUsers.filter((user) => user.driverId).map((user) => user.driverId));
  const availableDrivers = data.drivers.filter((driver) => !linkedDriverIds.has(driver.id));
  $("#user-driver").innerHTML = `<option value="">${t("dialog.select")}</option>${availableDrivers.map((driver) => `<option value="${escapeHtml(driver.id)}">${escapeHtml(driver.name)}</option>`).join("")}`;
}

async function loadManagedUsers() {
  $("#managed-users").innerHTML = `<p class="empty-state">${t("auth.loadingAccounts")}</p>`;
  try {
    const result = await apiRequest("/api/auth/users");
    managedUsers = result.users;
    fillAvailableDriverAccounts();
    renderManagedUsers();
  } catch (error) {
    console.error("Could not load authorized accounts.", error);
    $("#managed-users").innerHTML = `<p class="form-error">${t(apiErrorKey(error))}</p>`;
  }
}

async function openAccountDialog() {
  $("#password-change-form").reset();
  setAuthError("#password-error");
  $("#owner-user-panel").classList.toggle("is-hidden", authUser.role !== "owner");
  $("#user-create-form").reset();
  setAuthError("#user-create-error");
  updateDriverAccountField();
  $("#account-dialog").showModal();
  if (authUser.role === "owner") await loadManagedUsers();
}

async function submitLogin(event) {
  event.preventDefault();
  setAuthError("#login-error");
  const button = $("#login-submit");
  button.disabled = true;
  try {
    const formData = new FormData(event.currentTarget);
    const session = await apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        username: formData.get("username"),
        password: formData.get("password")
      })
    });
    acceptSession(session);
    $("#login-form").reset();
    if (!await loadAppData()) showLogin("api.connectionFailed");
  } catch (error) {
    console.error("Sign-in failed.", error);
    setAuthError("#login-error", apiErrorKey(error));
  } finally {
    button.disabled = false;
  }
}

async function submitPasswordChange(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  if (formData.get("newPassword") !== formData.get("confirmPassword")) {
    setAuthError("#password-error", "auth.passwordsMismatch");
    return;
  }
  setAuthError("#password-error");
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const result = await apiRequest("/api/auth/password", {
      method: "PUT",
      body: JSON.stringify({
        currentPassword: formData.get("currentPassword"),
        newPassword: formData.get("newPassword")
      })
    });
    csrfToken = result.csrfToken;
    form.reset();
    showToast("auth.passwordUpdated");
  } catch (error) {
    console.error("Could not change the account password.", error);
    setAuthError("#password-error", apiErrorKey(error));
  } finally {
    button.disabled = false;
  }
}

async function submitUserCreation(event) {
  event.preventDefault();
  setAuthError("#user-create-error");
  const form = event.currentTarget;
  const formData = new FormData(form);
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await apiRequest("/api/auth/users", {
      method: "POST",
      body: JSON.stringify({
        username: formData.get("username"),
        displayName: formData.get("displayName"),
        role: formData.get("role"),
        driverId: formData.get("driverId"),
        password: formData.get("password")
      })
    });
    form.reset();
    updateDriverAccountField();
    showToast("auth.accountCreated");
    await loadManagedUsers();
  } catch (error) {
    console.error("Could not create an account.", error);
    setAuthError("#user-create-error", apiErrorKey(error));
  } finally {
    button.disabled = false;
  }
}

async function changeUserStatus(button) {
  const user = managedUsers.find((item) => item.id === button.dataset.userStatus);
  if (!user) return;
  const activate = button.dataset.active !== "true";
  const confirmationKey = activate ? "auth.confirmActivate" : "auth.confirmDeactivate";
  if (!window.confirm(t(confirmationKey, { name: user.displayName }))) return;
  try {
    const result = await apiRequest(`/api/auth/users/${encodeURIComponent(user.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ active: activate })
    });
    managedUsers = result.users;
    fillAvailableDriverAccounts();
    renderManagedUsers();
    showToast("auth.accountUpdated");
  } catch (error) {
    console.error("Could not update account status.", error);
    setAuthError("#user-create-error", apiErrorKey(error));
  }
}

async function resetUserPassword(form) {
  const userId = form.dataset.resetForm;
  const user = managedUsers.find((item) => item.id === userId);
  const password = new FormData(form).get("password");
  if (!user || !window.confirm(t("auth.confirmResetPassword", { name: user.displayName }))) return;
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    await apiRequest(`/api/auth/users/${encodeURIComponent(user.id)}/password`, {
      method: "POST",
      body: JSON.stringify({ password })
    });
    form.reset();
    form.classList.add("is-hidden");
    showToast("auth.passwordUpdated");
  } catch (error) {
    console.error("Could not reset the account password.", error);
    setAuthError("#user-create-error", apiErrorKey(error));
  } finally {
    button.disabled = false;
  }
}

async function signOut() {
  try {
    await apiRequest("/api/auth/logout", { method: "POST", body: "{}" });
    $("#account-dialog").close();
    showLogin();
  } catch (error) {
    console.error("Could not sign out.", error);
    showToast(apiErrorKey(error));
  }
}

$("#language-select").addEventListener("change", (event) => changeLanguage(event.target.value));
$("#login-language-select").addEventListener("change", (event) => changeLanguage(event.target.value));
$("#login-form").addEventListener("submit", submitLogin);
$("#logout-button").addEventListener("click", signOut);
$("#account-button").addEventListener("click", openAccountDialog);
$("#password-change-form").addEventListener("submit", submitPasswordChange);
$("#user-create-form").addEventListener("submit", submitUserCreation);
$("#user-role").addEventListener("change", updateDriverAccountField);
$("#managed-users").addEventListener("click", (event) => {
  const statusButton = event.target.closest("[data-user-status]");
  if (statusButton) {
    changeUserStatus(statusButton);
    return;
  }
  const resetButton = event.target.closest("[data-user-reset]");
  if (resetButton) $(`[data-reset-form="${CSS.escape(resetButton.dataset.userReset)}"]`).classList.toggle("is-hidden");
});
$("#managed-users").addEventListener("submit", (event) => {
  const form = event.target.closest("[data-reset-form]");
  if (!form) return;
  event.preventDefault();
  resetUserPassword(form);
});
document.querySelectorAll(".close-account-dialog").forEach((button) => button.addEventListener("click", () => $("#account-dialog").close()));
initializeAuthentication();
