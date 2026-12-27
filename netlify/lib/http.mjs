/* Error que se le puede mostrar al cliente */
export class ApiError extends Error {
  constructor(status, code, message, detail) {
    super(message);
    this.status = status;
    this.code = code;
    this.detail = detail; // motivo técnico, solo para la consola
  }
}

export const readJson = async (req) => {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "INVALID_BODY", "Los datos enviados no son válidos");
  }
};

/* Convierte lo que devuelve o lanza la función en una respuesta JSON */
export const handle = (fn) => async (req, context) => {
  try {
    return Response.json(await fn(req, context), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof ApiError) {
      return Response.json({ code: err.code, message: err.message, detail: err.detail }, { status: err.status });
    }
    console.error(err);
    return Response.json(
      { code: "INTERNAL", message: "Hubo un problema en el servidor. Intentá de nuevo." },
      { status: 500 }
    );
  }
};
