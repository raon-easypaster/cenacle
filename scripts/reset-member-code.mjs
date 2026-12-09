#!/usr/bin/env node
/**
 * reset-member-code.mjs - generate a fresh invite code for an existing member.
 *
 * This automates the three manual steps of a "password reset": pick a new code,
 * hash it, and UPDATE the member's row. It stores only the SHA-256 hash, bumps
 * token_version to sign out existing sessions, and prints the raw code once.
 *
 * It runs a single UPDATE and lets wrangler print its own result. If wrangler
 * reports "Rows written: 1" the reset worked; "0" means the name/id matched no
 * one (nothing changed) - rerun with the right name or --id. The new code is
 * printed only after wrangler exits successfully.
 *
 * Usage (from the repo root):
 *   node scripts/reset-member-code.mjs "Alice"
 *   node scripts/reset-member-code.mjs --remote "Alice"
 *   node scripts/reset-member-code.mjs --remote --id 5
 *   node scripts/reset-member-code.mjs --url https://my-group.example.workers.dev "Alice"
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

function usage() {
  return [
    "사용법: node scripts/reset-member-code.mjs [--remote] [--url <주소>] [--db <DB이름>] <구성원 이름>",
    "        node scripts/reset-member-code.mjs [--remote] [--url <주소>] [--db <DB이름>] --id <구성원 번호>",
  ].join("\n");
}

function readFlagValue(argv, index, flag) {
  const value = argv[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`${flag} 뒤에 값을 넣어 주세요.`);
  }
  return value;
}

function parseArgs(argv) {
  let remote = false;
  let url = null;
  let db = null;
  let id = null;
  let help = false;
  const names = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") { help = true; continue; }
    if (arg === "--remote") { remote = true; continue; }
    if (arg === "--local") { remote = false; continue; }
    if (arg === "--url") { url = readFlagValue(argv, i, arg); i += 1; continue; }
    if (arg === "--db") { db = readFlagValue(argv, i, arg); i += 1; continue; }
    if (arg === "--id") { id = readFlagValue(argv, i, arg); i += 1; continue; }
    if (arg.startsWith("--")) throw new Error(`알 수 없는 옵션이에요: ${arg}`);
    names.push(arg);
  }

  if (help) return { help };
  if (id && names.length > 0) throw new Error("--id 와 구성원 이름 중 하나만 써 주세요.");
  if (!id && names.length === 0) throw new Error("구성원 이름이나 --id 를 넣어 주세요.");
  if (names.length > 1) throw new Error("구성원 이름은 하나만 넣어 주세요. 이름에 띄어쓰기가 있으면 따옴표로 감싸 주세요.");
  if (id && (!/^\d+$/.test(id) || Number(id) < 1)) {
    throw new Error("--id 에는 1 이상의 숫자를 넣어 주세요.");
  }

  return {
    remote,
    url,
    db,
    id: id ? Number(id) : null,
    name: names[0] || null,
  };
}

function targetLabel({ id, name }) {
  return id ? `번호 ${id}` : `"${name}"`;
}

function buildSql({ id, name, hash }) {
  const where = id ? `id = ${id}` : `name = '${sqlEscape(name)}'`;
  // The trailing changes() prints "members_updated": 1 (or 0) in wrangler's own
  // output, so you can see whether a row matched without parsing anything.
  return [
    "UPDATE members",
    `SET token_hash = '${hash}', token_version = token_version + 1, active = 1`,
    `WHERE ${where};`,
    "SELECT changes() AS members_updated;",
  ].join("\n") + "\n";
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`오류: ${err.message}\n`);
    console.error(usage());
    process.exit(1);
  }

  if (args.help) {
    console.log(usage());
    return;
  }

  const dbName = args.db || process.env.D1_DATABASE || DB_NAME;
  const base = inviteBase(args);
  const code = makeCode();
  const hash = sha256Hex(code);
  const sql = buildSql({ ...args, hash });

  console.log(`\n${dbName} (${args.remote ? "원격" : "로컬"})에서 ${targetLabel(args)} 의 초대 코드를 새로 만드는 중이에요...\n`);
  try {
    runSql(sql, { remote: args.remote, dbName, label: "reset-member-code" });
  } catch (err) {
    console.error(`\n새로 만들지 못했어요 - wrangler 에서 오류가 났어요. 아무것도 바뀌지 않았어요.`);
    if (err.message) console.error(err.message);
    process.exit(1);
  }

  // Wrangler printed "members_updated": 1 (or 0) in its output just above.
  // The code below is only live in the database if it updated 1 row.
  console.log(`\n끝났어요. 위 wrangler 출력에서 "members_updated" 값을 확인해 주세요:`);
  console.log(`  1 = 새 코드가 만들어졌어요. 예전 링크와 접속은 이제 쓸 수 없어요.`);
  console.log(`  0 = ${targetLabel(args)} 에 맞는 구성원이 없어요. 아무것도 바뀌지 않았고, 아래 코드는 쓸 수 없어요.\n`);

  console.log("=== 아래 초대 링크를 전해 주세요 (어디에도 저장되지 않아요 - 지금 복사해 두세요) ===\n");
  console.log(`  ${args.name ? args.name : `구성원 ${args.id}번`}: ${base}/?code=${code}`);
  console.log(`      코드: ${code}\n`);
  if (base === URL_PLACEHOLDER) {
    console.log(`(${URL_PLACEHOLDER} 자리를 배포한 주소로 바꾸거나, --url 을 붙이거나 APP_URL 을 설정해 주세요.)\n`);
  }
  console.log("======================================================\n");
}

main();
