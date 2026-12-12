import globals from "globals";
import base, { unusedVars } from "./base.js";

export default [
    ...base,
    {
        ignores: ["**/public/**", "next-env.d.ts"],
    },
    {
        files: ["**/*.{ts,tsx}"],
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
        rules: {
            "@typescript-eslint/no-unused-vars": unusedVars,
            "@typescript-eslint/triple-slash-reference": "off",
        },
    },
    {
        files: ["**/*.{js,cjs,mjs}"],
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
            },
        },
        rules: {
            "@typescript-eslint/no-require-imports": "off",
        },
    },
];
