import express from "express";
import incidenciasRoutes from "./routes/incidencias.js";

const app = express();

// montar las rutas 
app.use(express.json());
app.use("/incidencias", incidenciasRoutes);

app.get("/", (req, res) => {
    res.send("Hello World");
});

app.listen(3000,()=> {
    console.log("Server is running on port 3000");
});  

