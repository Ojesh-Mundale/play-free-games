import { spawnSync } from "node:child_process";

const [major, minor] = process.versions.node.split(".").map(Number);
const args = process.argv.slice(2);

if (major === 23 && minor < 4) args.unshift("--experimental-sqlite");

const result = spawnSync(process.execPath, args, { stdio: "inherit" });

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
