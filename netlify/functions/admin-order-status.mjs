import { getDb, getUserId, isAdminUser } from "../lib/firebase.mjs";
import { ApiError, handle, readJson } from "../lib/http.mjs";
import { setOrderStatus } from "../lib/orders.mjs";

export default handle(async (req, context) => {
  if (!(await isAdminUser(await getUserId(req)))) {
    throw new ApiError(403, "FORBIDDEN", "Tu cuenta no puede cambiar pedidos");
  }
  const body = await readJson(req);
  return setOrderStatus({ db: getDb(), orderId: context.params.id, status: body?.status });
});

export const config = { path: "/api/admin/orders/:id/status", method: "POST" };
