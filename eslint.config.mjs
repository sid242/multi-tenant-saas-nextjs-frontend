import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";
import { defineConfig, globalIgnores } from "eslint/config";

/*
 * Architecture boundaries (dependencies point DOWN only):
 *
 *   app (routes)  ->  features  ->  components (organisms -> molecules -> ui)  ->  lib / config
 *
 * - Nothing may deep-import a feature's internals: use its public API (@/features/<name>).
 * - Shared components and lib are lower layers: they never import features or routes.
 * - Features never import routes.
 */
const deepFeatureImport = {
  group: ["@/features/!(identity|access)/*", "@/features/identity/*/*", "@/features/access/*/*"],
  message:
    "Import from a feature's public API (@/features/<name> or @/features/<group>/<name>), not its internals.",
};
const noFeatures = {
  group: ["@/features/*"],
  message: "Shared components/lib must not depend on features.",
};
const noRoutes = { group: ["@/app/*"], message: "Lower layers must not depend on routes." };

export default defineConfig([
  ...nextVitals,
  ...nextTs,

  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [deepFeatureImport] }] },
  },

  {
    files: ["src/components/**/*.{ts,tsx}", "src/lib/**/*.{ts,tsx}", "src/config/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [deepFeatureImport, noFeatures, noRoutes] }],
    },
  },

  // Atoms and molecules sit below organisms.
  {
    files: ["src/components/ui/**/*.{ts,tsx}", "src/components/molecules/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            deepFeatureImport,
            noFeatures,
            noRoutes,
            {
              group: ["@/components/organisms/*"],
              message: "Atoms/molecules must not import organisms.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/components/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            deepFeatureImport,
            noFeatures,
            noRoutes,
            {
              group: ["@/components/organisms/*", "@/components/molecules/*"],
              message: "Atoms (ui) are the lowest UI layer.",
            },
          ],
        },
      ],
    },
  },

  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [deepFeatureImport, noRoutes] }] },
  },

  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.*", "src/lib/storage/**"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "localStorage",
          message: "Use clientStorage from '@/lib/storage' instead of raw localStorage.",
        },
        {
          name: "sessionStorage",
          message: "Use clientSessionStorage from '@/lib/storage' instead of raw sessionStorage.",
        },
      ],
    },
  },

  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.*", "src/lib/date*", "src/lib/i18n/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.property.name=/^(toLocaleDateString|toLocaleTimeString|toLocaleString)$/][callee.object.type='NewExpression'][callee.object.callee.name='Date']",
          message:
            "Use formatDate, formatDateOnly, or formatDateTime from '@/lib/format' instead of calling Date.toLocale* directly.",
        },
      ],
    },
  },

  prettier,

  globalIgnores([
    ".next",
    ".next/**",
    "node_modules/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
  ]),
]);
