const { spawn } = require("child_process");
const path = require("path");

const rootDir = __dirname;
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

function startService(name, args, cwd) {
  const proc = spawn(npmCmd, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  proc.on("exit", (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return proc;
}

const backend = startService("backend", ["start"], path.join(rootDir, "Backend"));
const frontend = startService("frontend", ["run", "dev"], path.join(rootDir, "Frontend", "frontend"));

function shutdown() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
