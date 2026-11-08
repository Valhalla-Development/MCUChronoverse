import { expect, test } from "bun:test";
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const requireFromDrei = createRequire(require.resolve("@react-three/drei"));

test("shares the configured text builder with Drei", () => {
    // Separate copies bypass the main-thread typesetting configuration used by the timeline.
    expect(realpathSync(requireFromDrei.resolve("troika-three-text"))).toBe(
        realpathSync(require.resolve("troika-three-text"))
    );
});
