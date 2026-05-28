#!/usr/bin/env node

import { main } from "../src/cli.mjs";

main(process.argv.slice(2)).catch((error) => {
  const label = error.label ? `${error.label}: ` : "";
  console.error(`${label}${error.message}`);
  process.exitCode = error.exitCode || 1;
});
