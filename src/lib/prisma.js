import { PrismaD1 } from "@prisma/adapter-d1";

import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis;
const CLOUDFLARE_CONTEXT = Symbol.for("__cloudflare-context__");
const CLOUDFLARE_PRISMA = Symbol.for("waitlyze.prisma.cloudflare");

function getD1Binding() {
  return globalThis[CLOUDFLARE_CONTEXT]?.env?.DB;
}

function requireD1Binding() {
  const d1 = getD1Binding();
  if (!d1) {
    throw new Error("Missing Cloudflare D1 database binding (env.DB).");
  }
  return d1;
}

// OpenNext creates a fresh request context (AsyncLocalStorage store) per request,
// so resolve the active request's D1 binding at call time instead of capturing it.
function createD1BindingProxy() {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        const binding = requireD1Binding();
        const value = Reflect.get(binding, prop, binding);
        if (typeof value !== "function") {
          return value;
        }
        return (...args) => {
          const currentBinding = requireD1Binding();
          return currentBinding[prop](...args);
        };
      },
      has(_target, prop) {
        return prop in requireD1Binding();
      },
    },
  );
}

function createPrismaClient() {
  const d1 = getD1Binding();

  if (d1) {
    const adapter = new PrismaD1(createD1BindingProxy());
    return new PrismaClient({ adapter });
  }

  // Local development / Node.js test environment fallback
  if (typeof process !== "undefined" && process.versions?.node) {
    try {
      // Dynamic import/require to prevent bundling native addons into Cloudflare Workers
      const nodeModule = process.getBuiltinModule?.("node:module");
      const req =
        typeof require !== "undefined" ? require : nodeModule?.createRequire?.(import.meta.url);
      if (req) {
        const { PrismaBetterSqlite3 } = req("@prisma/adapter-better-sqlite3");
        let url = process.env.DATABASE_URL || "file:./prisma/dev.db";
        if (!url.startsWith("file:")) {
          url = "file:./prisma/dev.db";
        }
        const filePath = url.replace(/^file:/, "");
        if (filePath && filePath !== ":memory:") {
          const fs =
            process.getBuiltinModule?.("node:fs") ||
            (typeof require !== "undefined" ? require("fs") : null);
          const path =
            process.getBuiltinModule?.("node:path") ||
            (typeof require !== "undefined" ? require("path") : null);
          if (fs && path) {
            const dir = path.dirname(
              path.resolve(/*turbopackIgnore: true*/ process.cwd(), filePath),
            );
            if (!fs.existsSync(dir)) {
              fs.mkdirSync(dir, { recursive: true });
            }
          }
        }
        const adapter = new PrismaBetterSqlite3({ url });
        let rawConnection = null;
        const connect = adapter.connect?.bind(adapter);
        if (typeof connect === "function") {
          adapter.connect = async () => {
            const connected = await connect();
            if (connected?.client) rawConnection = connected.client;
            return connected;
          };
        }
        const client = new PrismaClient({ adapter });
        Object.defineProperty(client, Symbol.for("waitlyze.betterSqlite3"), {
          value: () => rawConnection,
          configurable: false,
        });
        return client;
      }
    } catch (err) {
      console.error("Failed to initialize Prisma SQLite adapter:", err);
      throw err;
    }
  }

  throw new Error("Missing Cloudflare D1 database binding (env.DB).");
}

function getCloudflarePrisma() {
  let client = globalForPrisma[CLOUDFLARE_PRISMA];
  if (!client) {
    client = createPrismaClient();
    globalForPrisma[CLOUDFLARE_PRISMA] = client;
  }
  return client;
}

export function getPrisma() {
  if (getD1Binding()) {
    return getCloudflarePrisma();
  }

  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

const prisma = new Proxy(
  {},
  {
    get(target, prop, _receiver) {
      const client = getPrisma();
      const value = Reflect.get(client, prop, client);
      if (typeof value === "function") {
        return value.bind(client);
      }
      return value;
    },
  },
);

export default prisma;
