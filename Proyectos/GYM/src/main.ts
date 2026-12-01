// Selección de elementos con tipos
const btnVerPlanes = document.querySelector<HTMLButtonElement>("#btn-ver-planes");
const btnCta = document.querySelector<HTMLButtonElement>("#btn-cta");
const seccionPlanes = document.querySelector<HTMLElement>("#planes");
const formContacto = document.querySelector<HTMLFormElement>("#form-contacto");
const mensajeForm = document.querySelector<HTMLElement>("#mensaje-form");

// Scroll suave a planes
function scrollToPlanes() {
  if (!seccionPlanes) return;
  seccionPlanes.scrollIntoView({ behavior: "smooth" });
}

btnVerPlanes?.addEventListener("click", scrollToPlanes);
btnCta?.addEventListener("click", scrollToPlanes);

// Tipado para datos del formulario
interface DatosContacto {
  nombre: string;
  email: string;
  objetivo: string;
}

async function enviarDatosAlServidor(datos: DatosContacto): Promise<boolean> {
  try {
    const respuesta = await fetch("/api/send-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(datos),
    });

    if (!respuesta.ok) {
      return false;
    }

    const json = (await respuesta.json()) as { ok?: boolean };
    return Boolean(json.ok);
  } catch (error) {
    console.error("Error llamando al backend", error);
    return false;
  }
}

function obtenerDatosFormulario(form: HTMLFormElement): DatosContacto {
  const formData = new FormData(form);
  return {
    nombre: String(formData.get("nombre") ?? ""),
    email: String(formData.get("email") ?? ""),
    objetivo: String(formData.get("objetivo") ?? "bajar-peso"),
  };
}

function esEmailValido(email: string): boolean {
  const regex = /\S+@\S+\.\S+/;
  return regex.test(email);
}

// Manejo del envío del formulario con TS
formContacto?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!formContacto || !mensajeForm) return;

  const datos = obtenerDatosFormulario(formContacto);

  if (!datos.nombre.trim()) {
    mensajeForm.textContent = "Por favor, escribe tu nombre.";
    mensajeForm.style.color = "#ffb347";
    return;
  }

  if (!esEmailValido(datos.email)) {
    mensajeForm.textContent = "Introduce un email válido.";
    mensajeForm.style.color = "#ffb347";
    return;
  }

  mensajeForm.textContent = "Enviando solicitud...";
  mensajeForm.style.color = "#ccccdd";

  const ok = await enviarDatosAlServidor(datos);

  if (!ok) {
    mensajeForm.textContent = "Hubo un error al enviar la solicitud. Intenta de nuevo más tarde.";
    mensajeForm.style.color = "#ff6b6b";
    return;
  }

  mensajeForm.textContent = `¡Gracias ${datos.nombre}! Tu solicitud fue enviada correctamente.`;
  mensajeForm.style.color = "#4cd964";
  formContacto.reset();
});