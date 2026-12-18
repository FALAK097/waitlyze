"use client";

import { useState } from "react";

import { CodeBlock } from "@/components/shared/code-block";
import { Button } from "@/components/ui/button";

export function ApiExplorer() {
  const [result, setResult] = useState("");
  const [pending, setPending] = useState(false);

  async function inspectApi() {
    setPending(true);
    try {
      const response = await fetch("/openapi.json", { credentials: "omit" });
      if (!response.ok) throw new Error();
      const spec = await response.json();
      const operations = Object.entries(spec.paths).flatMap(([path, methods]) =>
        Object.keys(methods)
          .filter((method) => ["get", "post", "put", "patch", "delete"].includes(method))
          .map((method) => `${method.toUpperCase()} ${path}`),
      );
      setResult(`${spec.info.title} · OpenAPI ${spec.openapi}\n${operations.join("\n")}`);
    } catch {
      setResult("Could not load the API description. Try again or open the JSON link above.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="not-prose my-4 min-w-0">
      <Button
        variant="plain"
        size="auto"
        type="button"
        disabled={pending}
        onClick={inspectApi}
        className="rounded-lg bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground disabled:opacity-60"
      >
        {pending ? "Loading…" : "Run GET /openapi.json"}
      </Button>
      <p role="status" className="sr-only">
        {result.split("\n")[0]}
      </p>
      {result && (
        <CodeBlock className="mt-3" code={result} label="API operations" language="text" />
      )}
    </div>
  );
}
