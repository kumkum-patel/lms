#!/usr/bin/env node
/**
 * verify-placement-module.js
 *
 * Run this from the project root (the folder containing `server/` and `client/`).
 * It does NOT hardcode a file list — it dynamically scans every .js/.jsx file
 * under server/ and client/src/, and for each `import ... from "./x"` or
 * `import ... from "../x"` statement, checks that the target file actually
 * exists on disk. That's what actually catches "wired up wrong" bugs
 * (typo'd import path, moved file, wrong relative depth, etc.) — file
 * existence alone doesn't.
 *
 * Usage:
 *   node verify-placement-module.js
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT = process.cwd();
const SERVER_DIR = path.join(ROOT, "server");
const CLIENT_SRC_DIR = path.join(ROOT, "client", "src");

let errors = 0;
let warnings = 0;
let checkedFiles = 0;

const log = {
  ok: (msg) => console.log(`  \x1b[32m✓\x1b[0m ${msg}`),
  fail: (msg) => { console.log(`  \x1b[31m✗\x1b[0m ${msg}`); errors++; },
  warn: (msg) => { console.log(`  \x1b[33m!\x1b[0m ${msg}`); warnings++; },
  section: (msg) => console.log(`\n\x1b[1m${msg}\x1b[0m`),
};

// ── Walk a directory recursively, skipping node_modules ─────────
function walk(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(walk(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      results.push(full);
    }
  }
  return results;
}

// ── Strip comments so commented-out import lines aren't flagged ──
function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "") // block comments
    .replace(/^\s*\/\/.*$/gm, "");     // full-line // comments (safe: doesn't touch // inside strings on the same line as code)
}

// ── Extract relative import paths from a file's source ──────────
function extractRelativeImports(source) {
  const clean = stripComments(source);
  const importRegex = /import\s+(?:[^'"]+from\s+)?["'](\.[^"']+)["']/g;
  const requireRegex = /require\(\s*["'](\.[^"']+)["']\s*\)/g;
  const found = [];
  let m;
  while ((m = importRegex.exec(clean))) found.push(m[1]);
  while ((m = requireRegex.exec(clean))) found.push(m[1]);
  return found;
}

// ── Try to resolve a relative import to an actual file on disk ──
function resolveImport(fromFile, importPath) {
  const base = path.resolve(path.dirname(fromFile), importPath);
  const candidates = [
    base,
    `${base}.js`,
    `${base}.jsx`,
    `${base}.json`,
    path.join(base, "index.js"),
    path.join(base, "index.jsx"),
  ];
  return candidates.some((c) => fs.existsSync(c));
}

console.log("═".repeat(60));
console.log("  PROJECT VERIFICATION (Placement + Examination modules)");
console.log("═".repeat(60));

// ── 1. Confirm expected top-level structure exists ───────────────
log.section("1. Project structure");
[SERVER_DIR, CLIENT_SRC_DIR, path.join(SERVER_DIR, "routes", "placementRoutes.js")].forEach((p) => {
  fs.existsSync(p) ? log.ok(path.relative(ROOT, p)) : log.fail(`MISSING: ${path.relative(ROOT, p)}`);
});

const placementFrontendDir = path.join(CLIENT_SRC_DIR, "pages", "placement");
if (!fs.existsSync(placementFrontendDir)) {
  log.fail(`MISSING: client/src/pages/placement/ (entire Placement frontend folder not found)`);
} else {
  log.ok("client/src/pages/placement/ exists");
}

// ── 2. Syntax-check every backend .js file with `node --check` ──
log.section("2. Backend syntax check (node --check)");
const backendFiles = walk(SERVER_DIR, [".js"]);
if (backendFiles.length === 0) {
  log.fail("No .js files found under server/ — is this the right directory?");
} else {
  for (const file of backendFiles) {
    checkedFiles++;
    try {
      execSync(`node --check "${file}"`, { stdio: "pipe" });
    } catch (e) {
      log.fail(`SYNTAX ERROR in ${path.relative(ROOT, file)}`);
      console.log(e.stderr?.toString() || e.message);
    }
  }
  log.ok(`${backendFiles.length} backend .js files parsed successfully`);
}

// ── 3. Check every relative import in server/ and client/src/ resolves ──
log.section("3. Import resolution (server/)");
let brokenImports = 0;
for (const file of backendFiles) {
  const source = fs.readFileSync(file, "utf8");
  for (const imp of extractRelativeImports(source)) {
    if (!resolveImport(file, imp)) {
      log.fail(`${path.relative(ROOT, file)} imports "${imp}" — target not found`);
      brokenImports++;
    }
  }
}
if (brokenImports === 0) log.ok("All relative imports in server/ resolve to real files");

log.section("4. Import resolution (client/src/)");
const frontendFiles = walk(CLIENT_SRC_DIR, [".js", ".jsx"]);
let brokenFrontendImports = 0;
for (const file of frontendFiles) {
  const source = fs.readFileSync(file, "utf8");
  for (const imp of extractRelativeImports(source)) {
    if (!resolveImport(file, imp)) {
      log.fail(`${path.relative(ROOT, file)} imports "${imp}" — target not found`);
      brokenFrontendImports++;
    }
  }
}
if (brokenFrontendImports === 0) log.ok(`All relative imports across ${frontendFiles.length} client files resolve to real files`);

// ── 5. Confirm the Placement route is actually mounted in server.js ──
log.section("5. Route mounting");
const serverJsPath = path.join(SERVER_DIR, "server.js");
if (fs.existsSync(serverJsPath)) {
  const serverSrc = fs.readFileSync(serverJsPath, "utf8");
  if (/placementRoutes/.test(serverSrc) && /["']\/api\/placement["']/.test(serverSrc)) {
    log.ok('server.js imports placementRoutes and mounts it at "/api/placement"');
  } else {
    log.fail("server.js does NOT appear to mount placementRoutes at /api/placement");
  }
} else {
  log.fail("server/server.js not found");
}

// ── 6. Confirm the Placement routes are wired into App.jsx ──────
log.section("6. Frontend routing");
const appJsxPath = path.join(CLIENT_SRC_DIR, "App.jsx");
if (fs.existsSync(appJsxPath)) {
  const appSrc = fs.readFileSync(appJsxPath, "utf8");
  if (/path=["']\/placement["']/.test(appSrc) && /PlacementLayout/.test(appSrc)) {
    log.ok('App.jsx has a <Route path="/placement" element={<PlacementLayout />}> block');
  } else {
    log.fail("App.jsx does NOT appear to have the /placement route wired up");
  }
} else {
  log.fail("client/src/App.jsx not found");
}

// ── 7. Confirm the User model includes the new roles ─────────────
log.section("7. Role/schema additions");
const userModelPath = path.join(SERVER_DIR, "models", "User.js");
if (fs.existsSync(userModelPath)) {
  const src = fs.readFileSync(userModelPath, "utf8");
  ["tpo", "super_admin"].forEach((role) => {
    src.includes(`"${role}"`) ? log.ok(`User.js role enum includes "${role}"`) : log.fail(`User.js role enum missing "${role}"`);
  });
} else {
  log.fail("server/models/User.js not found");
}

const studentModelPath = path.join(SERVER_DIR, "models", "Student.js");
if (fs.existsSync(studentModelPath)) {
  const src = fs.readFileSync(studentModelPath, "utf8");
  src.includes("isAtss") ? log.ok('Student.js has the "isAtss" field') : log.fail('Student.js is missing "isAtss"');
} else {
  log.fail("server/models/Student.js not found");
}

// ── 8. Examination module route mounting ─────────────────────
log.section("8. Examination module route mounting");
if (fs.existsSync(serverJsPath)) {
  const serverSrc = fs.readFileSync(serverJsPath, "utf8");
  const examChecks = [
    { name: "examRoutes", pattern: /examRoutes/, mount: /["']\/api\/exam["']/ },
    { name: "examDocumentRoutes", pattern: /examDocumentRoutes/, mount: /["']\/api\/exam-documents["']/ },
    { name: "classroomAllocationRoutes", pattern: /classroomAllocationRoutes/, mount: /["']\/api\/classroom-allocations["']/ },
  ];
  examChecks.forEach(({ name, pattern, mount }) => {
    if (pattern.test(serverSrc) && mount.test(serverSrc)) {
      log.ok(`server.js imports and mounts ${name}`);
    } else {
      log.fail(`server.js does NOT mount ${name} correctly`);
    }
  });
}

log.section("9. Examination module frontend routing");
if (fs.existsSync(appJsxPath)) {
  const appSrc = fs.readFileSync(appJsxPath, "utf8");
  const examRoutePaths = [
    "exam-documents", "classroom-allocation", "examination-dashboard",
    "exam-timetable", "roll-number-sheets", "exam-notices", "exam-circulars", "download-center",
  ];
  examRoutePaths.forEach((p) => {
    const count = (appSrc.match(new RegExp(`path=["']${p}["']`, "g")) || []).length;
    if (count > 0) {
      log.ok(`App.jsx has ${count} route(s) for path="${p}"`);
    } else {
      log.warn(`App.jsx has no route for path="${p}" (may be intentional if that page isn't built yet)`);
    }
  });
}

// ── Summary ────────────────────────────────────────────────────
console.log("\n" + "═".repeat(60));
console.log(`  Backend files checked: ${checkedFiles}`);
console.log(`  Frontend files scanned: ${frontendFiles.length}`);
if (errors === 0) {
  console.log(`  \x1b[32mALL CHECKS PASSED\x1b[0m (${warnings} warning(s))`);
} else {
  console.log(`  \x1b[31m${errors} CHECK(S) FAILED\x1b[0m (${warnings} warning(s))`);
}
console.log("═".repeat(60));

process.exit(errors > 0 ? 1 : 0);
