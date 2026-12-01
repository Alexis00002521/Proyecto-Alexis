const path = require("path");
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Servir archivos estáticos (frontend)
app.use(express.static(path.join(__dirname)));

// Endpoint para enviar correo
app.post("/api/send-email", async (req, res) => {
  const { nombre, email, objetivo } = req.body || {};

  if (!nombre || !email) {
    return res.status(400).json({ ok: false, error: "Faltan campos requeridos" });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: `"Web GYM" <${process.env.SMTP_USER}>`,
      to: process.env.GYM_EMAIL_TO,
      subject: `Nueva clase de prueba: ${nombre}`,
      text: `Nombre: ${nombre}\nEmail: ${email}\nObjetivo: ${objetivo}`,
    });

    console.log("Correo enviado:", info.messageId);
    res.json({ ok: true });
  } catch (error) {
    console.error("Error enviando correo:", error);
    res.status(500).json({ ok: false, error: "No se pudo enviar el correo" });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});

