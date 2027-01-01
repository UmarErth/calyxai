import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";

execFileSync("cargo", ["build", "--manifest-path", "rust/conversations/Cargo.toml", "--release", "--target", "wasm32-unknown-unknown"], { stdio: "inherit" });
mkdirSync("src/wasm", { recursive: true });
copyFileSync("rust/conversations/target/wasm32-unknown-unknown/release/calyx_conversations.wasm", "src/wasm/conversations.wasm");
