import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { buildSeedData } from "../data/seed.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "..", "data", "db.json");

export const ensureDb = (force = false) => {
  if (force || !fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(buildSeedData(), null, 2));
    console.log(`Base de datos inicializada en ${DB_PATH}`);
  }
};

export const readData = () => {
  try {
    const data = fs.readFileSync(DB_PATH, "utf8");
    return JSON.parse(data);
  } catch (error) {
    console.log(error);
    return { users: [], deletedUsers: [], products: [], sales: [], restocks: [] };
  }
};

export const writeData = (data) => {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
};
