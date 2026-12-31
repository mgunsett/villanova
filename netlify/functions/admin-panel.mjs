import { accounts } from "../lib/accounts.mjs";
import {
  adjustStock, createSale, deleteCustomer, deleteProduct, loadPanel, saveCustomer, saveProduct, setProductActive, transferStock,
} from "../lib/admin.mjs";
import { getDb, getUserId, isAdminUser } from "../lib/firebase.mjs";
import { ApiError, handle, readJson } from "../lib/http.mjs";

const actions = {
  load: loadPanel,
  sale: createSale,
  "stock-adjust": adjustStock,
  "stock-transfer": transferStock,
  "product-save": saveProduct,
  "product-active": setProductActive,
  "product-delete": deleteProduct,
  "customer-save": saveCustomer,
  "customer-delete": deleteCustomer,
};

export default handle(async (req, context) => {
  const adminId = await getUserId(req);
  if (!(await isAdminUser(adminId))) throw new ApiError(403, "FORBIDDEN", "Tu cuenta no puede usar el panel");

  const { action } = context.params;
  if (!Object.hasOwn(actions, action)) throw new ApiError(404, "NOT_FOUND", "No existe");
  return actions[action]({ db: getDb(), accounts, adminId, body: await readJson(req) });
});

export const config = { path: "/api/admin/panel/:action", method: "POST" };
