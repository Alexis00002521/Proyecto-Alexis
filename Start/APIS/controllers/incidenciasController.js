import fs from "fs";

export const readData = () => {
  try {
    const data = fs.readFileSync("./db.json", "utf8");
    return JSON.parse(data);
  } catch (error) {
    console.log(error);
    return { incidencias: [] };
  }
};

export const writeData = (data) => {
  try {
    fs.writeFileSync("./db.json", JSON.stringify(data, null, 2));
  } catch (error) {
    console.log(error);
  }
};
