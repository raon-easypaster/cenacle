#!/usr/bin/env node
/**
 * seed-members.mjs - one-time, local invite-code provisioning.
 *
 * For each name you pass, it generates a readable code (e.g. coral-maple-7382),
 * prints "name -> code" for you to hand out, and writes ONLY the SHA-256
 * token_hash into D1. The raw code is never stored anywhere by this script,
 * so copy the printed codes before they scroll away.
 *
 * Usage (from the repo root):
 *   node scripts/seed-members.mjs "Alice" "Bob"
 *   node scripts/seed-members.mjs --remote "Alice" "Bob"     # write to deployed (remote) D1
 *   node scripts/seed-members.mjs --admin "You" -- "Alice"   # names before -- are admins
 *   node scripts/seed-members.mjs --url https://my-group.example.workers.dev "Alice"
 *
 * Invite links use, in order: the --url flag, the APP_URL env var, or a
 * "<your-app-url>" placeholder you can replace by hand. The D1 database name
 * defaults to the DB_NAME constant below (override with --db or D1_DATABASE).
 *
 * It shells out to `wrangler d1 execute <db>` so it uses your existing wrangler
 * auth. Add --remote to target the deployed DB instead of local.
 */

import {
  DB_NAME,
  URL_PLACEHOLDER,
  inviteBase,
  makeCode,
  runSql,
  sha256Hex,
  sqlEscape,
} from "./invite-utils.mjs";

function parseArgs(argv) {
  let remote = false;
  let url = null;
  let db = null;
  const adminNames = [];
  const memberNames = [];
  let bucket = memberNames; // names default to members

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--remote") { remote = true; continue; }
    if (arg === "--local") { remote = false; continue; } // explicit; local is the default
    if (arg === "--admin") { bucket = adminNames; continue; }
    if (arg === "--") { bucket = memberNames; continue; }
    if (arg === "--url") { url = argv[++i]; continue; }
    if (arg === "--db") { db = argv[++i]; continue; }
    bucket.push(arg);
  }

  return { remote, url, db, adminNames, memberNames };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const { remote, adminNames, memberNames } = args;
  const dbName = args.db || process.env.D1_DATABASE || DB_NAME;
  const base = inviteBase(args);
  const people = [
    ...adminNames.map((name) => ({ name, role: "admin" })),
    ...memberNames.map((name) => ({ name, role: "member" })),
  ];

  if (people.length === 0) {
    console.error(
      "사용법: node scripts/seed-members.mjs [--remote] [--url <주소>] [--db <DB이름>] " +
      "[--admin <관리자 이름...> --] <구성원 이름...>");
    process.exit(1);
  }

  const now = Date.now();
  const handouts = [];
  const usedCodes = new Set();

  const values = people.map(({ name, role }) => {
    let code;
    do { code = makeCode(); } while (usedCodes.has(code));
    usedCodes.add(code);
    handouts.push({ name, role, code });
    const hash = sha256Hex(code);
    return `('${sqlEscape(name)}', '${hash}', 1, '${role}', ${now})`;
  });

  const sql =
    "INSERT INTO members (name, token_hash, token_version, role, joined_at) VALUES " +
    values.join(", ") + ";";

  console.log(`\n구성원 ${people.length}명을 ${dbName} (${remote ? "원격" : "로컬"})에 넣는 중이에요...\n`);
  runSql(sql, { remote, dbName, label: "seed-members" });

  console.log("\n=== 아래 초대 링크를 나눠 주세요 (어디에도 저장되지 않아요 - 지금 복사해 두세요) ===\n");
  for (const { name, role, code } of handouts) {
    const tag = role === "admin" ? " [관리자]" : "";
    console.log(`  ${name}${tag}: ${base}/?code=${code}`);
    console.log(`      코드: ${code}\n`);
  }
  if (base === URL_PLACEHOLDER) {
    console.log(`(${URL_PLACEHOLDER} 자리를 배포한 주소로 바꾸거나, --url 을 붙이거나 APP_URL 을 설정해 주세요.)\n`);
  }
  console.log("=======================================================\n");
}

main();
