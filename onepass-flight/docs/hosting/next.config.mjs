// Static export cannot hold app/api/*/route.ts, so only .tsx files become pages. worker/entry.mjs answers those paths.
export default { output: "export", pageExtensions: ["tsx"] };
