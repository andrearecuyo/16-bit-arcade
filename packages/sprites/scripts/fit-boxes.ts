// pnpm --filter @p1/sprites fit-boxes : reads every drawing and writes the hit and body boxes the fight engine uses.
// Run it after any change to the poses, the parts or the timing. A test fails when the file is out of date.
import { writeFileSync } from "node:fs";
import { boxesSource } from "../src/fit.ts";
writeFileSync(new URL("../../shared/src/boxes.ts", import.meta.url), boxesSource());
console.log("wrote packages/shared/src/boxes.ts");
