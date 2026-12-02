import * as z from "./v4/classic/external.mjs";
export * from "./v4/classic/external.mjs";
// Aliasing the binding, instead of `export default z`, keeps the default export a
// re-export of `z` rather than a fresh namespace value. Rollup and Webpack can then
// shake `import z from "./index.mjs"` as they already shake `import { z } from "./index.mjs"` — without
// this they pull in every locale. See #6050.
export { z, z as default };
