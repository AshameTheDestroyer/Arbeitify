import globals from "globals";
import base, { unusedVars } from "./base.js";

export default [
    ...base,
    {
        files: ["**/*.{ts,tsx}"],
        languageOptions: {
            globals: {
                ...globals.node,
            },
        },
        rules: {
            "@typescript-eslint/no-unused-vars": unusedVars,
            "@typescript-eslint/no-unsafe-function-type": "off",
        },
    },
    {
        files: ["**/*.{js,cjs,mjs}"],
        languageOptions: {
            globals: {
                ...globals.node,
            },
        },
        rules: {
            "@typescript-eslint/no-require-imports": "off",
        },
    },
];
