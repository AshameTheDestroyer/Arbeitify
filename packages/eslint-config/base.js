import js from "@eslint/js";
import tseslint from "typescript-eslint";

const unusedVars = [
    "error",
    {
        argsIgnorePattern: "^_",
        varsIgnorePattern: "^_",
        caughtErrorsIgnorePattern: "^_",
    },
];

export default tseslint.config(
    {
        ignores: ["**/dist/**", "**/node_modules/**", "**/.next/**", "**/.expo/**", "**/coverage/**"],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        rules: {
            "@typescript-eslint/no-unused-vars": unusedVars,
        },
    },
);

export { unusedVars };
