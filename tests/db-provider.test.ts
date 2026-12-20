import { describe, expect, it } from "vitest";
import { dbProvider } from "@/lib/db-provider";

describe("dbProvider (label only, no leaking)", () => {
  it("classifies neon / supabase / generic / unset", () => {
    expect(dbProvider("postgresql://u:p@ep-x-pooler.us-east-2.aws.neon.tech/db?sslmode=require")).toBe("neon");
    expect(dbProvider("postgresql://u:p@aws-0.pooler.supabase.com:6543/postgres")).toBe("supabase");
    expect(dbProvider("postgresql://u:p@db.example.com:5432/app")).toBe("postgres");
    expect(dbProvider("")).toBe("unconfigured");
    expect(dbProvider(undefined)).toBe("unconfigured");
  });
});
