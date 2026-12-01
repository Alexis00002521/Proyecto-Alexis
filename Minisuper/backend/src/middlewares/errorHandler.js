// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "JSON inválido en el cuerpo de la petición" });
  }
  console.error(err);
  res.status(500).json({ message: "Error interno del servidor" });
};
