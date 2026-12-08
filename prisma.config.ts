import "dotenv/config";
import { definePrismaConfig } from "prisma/config";
import { defineConfig as ormConfig, postgres18, postgresDriver } from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  orm: ormConfig({
    contract: {
      path: "./prisma/contract.prisma", // <--- ИСПРАВЛЕННЫЙ ПУТЬ
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    db: {
      connection: process.env["DATABASE_URL"]!,
    },
  }),
});