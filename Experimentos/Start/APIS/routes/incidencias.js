

import express from "express";
import { readData, writeData } from "../controllers/incidenciasController.js";

const router = express.Router();

router.get("/", (req, res) => {
  const data = readData();
  res.json(data.incidencias || []);
});

router.post("/", (req, res) => {
  const { empleado, area, descripcion, prioridad, estado } = req.body;

  if (!empleado || !area || !descripcion || !prioridad || !estado) {
    return res.status(400).json({ message: "Faltan campos requeridos" });
  }

  const data = readData();
  const incidencias = data.incidencias || [];

  const nuevaIncidencia = {
    id: incidencias.length ? incidencias[incidencias.length - 1].id + 1 : 1,
    empleado,
    area,
    descripcion,
    prioridad,
    estado,
  };

  incidencias.push(nuevaIncidencia);
  writeData({ ...data, incidencias });

  return res.status(201).json({ //respuesta con el código de estado 201 (creado) y un mensaje de éxito
    mensaje: "Incidencia registrada correctamente"
  });
});

export default router;
