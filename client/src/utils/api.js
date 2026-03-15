const BASE = import.meta.env.VITE_API_URL || "/api";

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

export const api = {
  createBill: (body) =>
    apiFetch("/bills", { method: "POST", body: JSON.stringify(body) }),
  getBills: (page = 1) => apiFetch(`/bills?page=${page}`),
  getBill: (id) => apiFetch(`/bills/${id}`),
  searchBills: (q) => apiFetch(`/bills/search/${encodeURIComponent(q)}`),
  getPending: () => apiFetch("/bills/reports/pending"),
  updatePayment: (id, paid_amount) =>
    apiFetch(`/bills/${id}/payment`, {
      method: "PATCH",
      body: JSON.stringify({ paid_amount }),
    }),
  getPdfLink: async (id) => {
    const data = await apiFetch(`/bills/${id}/pdf`);
    return { pdf_url: data.pdf_url };
  },
  getCustomerHistory: (mobile) => apiFetch(`/bills/customer/${mobile}/history`),
  searchCustomers: (q) => apiFetch(`/bills/search/${encodeURIComponent(q)}`),
  updatePayment: (id, paid_amount, note = "") =>
    apiFetch(`/bills/${id}/payment`, {
      method: "PATCH",
      body: JSON.stringify({ paid_amount, note }),
    }),
};
