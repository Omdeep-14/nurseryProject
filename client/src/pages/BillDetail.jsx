import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { api } from "../utils/api";
import { numberToWords, formatDate } from "../utils/helpers";

export default function BillDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [bill, setBill] = useState(null);
  const [payInput, setPayInput] = useState("");
  const [updating, setUpdating] = useState(false);
  const printRef = useRef();

  useEffect(() => {
    api
      .getBill(id)
      .then(setBill)
      .catch(() => toast.error("Bill not found"));
  }, [id]);

  if (!bill)
    return (
      <div className="page">
        <p>Loading...</p>
      </div>
    );

  function buildWhatsAppMessage() {
    const lines = bill.items
      .map(
        (i) =>
          `  • ${i.item_name} x${i.qty} = ₹${parseFloat(i.total).toFixed(2)}`,
      )
      .join("\n");
    return encodeURIComponent(
      `🌿 *Sarthak Nursery* — Bill #${bill.id}\n` +
        `Date: ${formatDate(bill.bill_date)}\n` +
        `Customer: ${bill.customer_name}\n\n` +
        `Items:\n${lines}\n\n` +
        `Subtotal: ₹${parseFloat(bill.subtotal).toFixed(2)}\n` +
        (bill.transport > 0
          ? `Transport: ₹${parseFloat(bill.transport).toFixed(2)}\n`
          : "") +
        (bill.discount > 0
          ? `Discount: -₹${parseFloat(bill.discount).toFixed(2)}\n`
          : "") +
        (bill.advance > 0
          ? `Advance: -₹${parseFloat(bill.advance).toFixed(2)}\n`
          : "") +
        `*Grand Total: ₹${parseFloat(bill.grand_total).toFixed(2)}*\n` +
        `(${numberToWords(bill.grand_total)} Rupees Only)\n\n` +
        `Thank you! Visit Again 🌱\nPhone: 9373745366 / 9552163110`,
    );
  }

  async function markPaid() {
    if (!payInput) return;
    const newPayment = parseFloat(payInput);
    if (isNaN(newPayment) || newPayment <= 0) return;

    setUpdating(true);
    try {
      const totalPaid = parseFloat(bill.paid_amount || 0) + newPayment;
      const result = await api.updatePayment(
        id,
        totalPaid,
        `Received ₹${newPayment.toFixed(2)}`,
      );
      setBill((prev) => ({
        ...prev,
        paid_amount: totalPaid,
        status: result.status,
      }));

      setPayInput("");
      toast.success(`Payment of ₹${newPayment.toFixed(2)} recorded`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setUpdating(false);
    }
  }

  const statusClass = {
    paid: "badge-paid",
    partial: "badge-partial",
    pending: "badge-pending",
  };

  const handleSendWhatsApp = async (e) => {
    e.preventDefault();
    try {
      const { pdf_url } = await api.getPdfLink(bill.id);
      const msg = encodeURIComponent(
        `🌿 *Sarthak Nursery* — Bill #${bill.id}\n` +
          `Date: ${formatDate(bill.bill_date)}\n` +
          `Customer: ${bill.customer_name}\n` +
          `*Grand Total: ₹${parseFloat(bill.grand_total).toFixed(2)}*\n\n` +
          `📄 Download Bill: ${pdf_url}\n\n` +
          `Thank you! Visit Again 🌱\nPhone: 9373745366 / 9552163110`,
      );
      const phone = bill.mobile.replace(/\D/g, "");
      window.open(`https://wa.me/91${phone}?text=${msg}`, "_blank");
    } catch (err) {
      console.error("WhatsApp error:", err);
      toast.error("Failed to generate PDF");
    }
  };

  const paidAmount = parseFloat(bill.paid_amount || 0);
  const balanceDue = bill.grand_total - paidAmount;

  return (
    <div className="page">
      {/* Action buttons */}
      <div
        className="no-print"
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          marginBottom: 20,
          flexWrap: "wrap",
        }}
      >
        <button className="btn btn-gray" onClick={() => nav(-1)}>
          ← Back
        </button>
        <button className="btn btn-green" onClick={() => window.print()}>
          🖨️ Print Bill
        </button>
        <button className="btn btn-orange" onClick={handleSendWhatsApp}>
          📱 Send on WhatsApp
        </button>
        <span className={`badge ${statusClass[bill.status]}`}>
          {bill.status}
        </span>
      </div>

      {/* Payment updater */}
      {bill.status !== "paid" && (
        <div className="card no-print" style={{ background: "#fff8e1" }}>
          <div
            style={{
              display: "flex",
              gap: 24,
              marginBottom: 10,
              flexWrap: "wrap",
            }}
          >
            <div>
              <strong>Grand Total:</strong> ₹
              {parseFloat(bill.grand_total).toFixed(2)}
            </div>
            <div>
              <strong>Paid:</strong> ₹{paidAmount.toFixed(2)}
            </div>
            <div style={{ color: "#c62828" }}>
              <strong>Pending: ₹{balanceDue.toFixed(2)}</strong>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input
              type="number"
              style={{
                padding: "8px 12px",
                border: "1.5px solid #ddd",
                borderRadius: 6,
                width: 160,
              }}
              placeholder="Amount received"
              value={payInput}
              onChange={(e) => setPayInput(e.target.value)}
            />
            <button
              className="btn btn-green"
              onClick={markPaid}
              disabled={updating}
            >
              Mark Paid
            </button>
          </div>
        </div>
      )}

      {/* ===== PRINTABLE BILL ===== */}
      <div className="print-bill" ref={printRef} style={{ display: "block" }}>
        <div className="pb-header">
          <h1>Sarthak Nursery</h1>
          <div>Phone: 9373745366 / 9552163110</div>
          <div>Kadamwakwasti Pandavdand, Pune – 412201</div>
        </div>

        <div className="pb-meta">
          <div>
            <strong>Customer:</strong> {bill.customer_name}
            <br />
            <strong>Mobile:</strong> {bill.mobile}
            <br />
            {bill.address && (
              <>
                <strong>Address:</strong> {bill.address}
                <br />
              </>
            )}
          </div>
          <div style={{ textAlign: "right" }}>
            <strong>Bill No:</strong> #{bill.id}
            <br />
            <strong>Date:</strong> {formatDate(bill.bill_date)}
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {bill.items.map((item, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{item.item_name}</td>
                <td>₹{parseFloat(item.price).toFixed(2)}</td>
                <td>{item.qty}</td>
                <td>₹{parseFloat(item.total).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="pb-totals">
          <table style={{ marginLeft: "auto", width: 260 }}>
            <tbody>
              <tr>
                <td>Subtotal</td>
                <td>₹{parseFloat(bill.subtotal).toFixed(2)}</td>
              </tr>
              {bill.transport > 0 && (
                <tr>
                  <td>Transport</td>
                  <td>₹{parseFloat(bill.transport).toFixed(2)}</td>
                </tr>
              )}
              {bill.discount > 0 && (
                <tr>
                  <td>Discount</td>
                  <td>-₹{parseFloat(bill.discount).toFixed(2)}</td>
                </tr>
              )}
              {bill.advance > 0 && (
                <tr>
                  <td>Advance</td>
                  <td>-₹{parseFloat(bill.advance).toFixed(2)}</td>
                </tr>
              )}
              <tr style={{ fontWeight: 700, fontSize: "1.05em" }}>
                <td>Grand Total</td>
                <td>₹{parseFloat(bill.grand_total).toFixed(2)}</td>
              </tr>
              {paidAmount > 0 && (
                <tr style={{ color: "#2e7d32" }}>
                  <td>Paid</td>
                  <td>₹{paidAmount.toFixed(2)}</td>
                </tr>
              )}
              {bill.status !== "paid" && (
                <tr
                  style={{
                    fontWeight: 700,
                    color: "#c62828",
                    fontSize: "1.05em",
                  }}
                >
                  <td>Balance Due</td>
                  <td>₹{balanceDue.toFixed(2)}</td>
                </tr>
              )}
              {bill.status === "paid" && (
                <tr style={{ fontWeight: 700, color: "#2e7d32" }}>
                  <td colSpan={2} style={{ textAlign: "center" }}>
                    ✓ PAID IN FULL
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <div
            style={{ marginTop: 8, fontStyle: "italic", fontSize: "0.85em" }}
          >
            {numberToWords(bill.grand_total)} Rupees Only
          </div>
        </div>

        <div className="pb-sig">
          Sarthak Kalbhor
          <br />
          <em>"Visit Again"</em>
        </div>
      </div>

      {/* Screen card view */}
      <div className="card no-print">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 20,
          }}
        >
          <div>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
              {bill.customer_name}
            </div>
            <div style={{ color: "#666" }}>📞 {bill.mobile}</div>
            {bill.address && (
              <div style={{ color: "#666", fontSize: "0.9rem" }}>
                {bill.address}
              </div>
            )}
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ color: "#888", fontSize: "0.85rem" }}>
              Bill #{bill.id}
            </div>
            <div>{formatDate(bill.bill_date)}</div>
          </div>
        </div>

        <table className="item-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {bill.items.map((item, i) => (
              <tr key={i}>
                <td>{item.item_name}</td>
                <td>₹{parseFloat(item.price).toFixed(2)}</td>
                <td>{item.qty}</td>
                <td>
                  <strong>₹{parseFloat(item.total).toFixed(2)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ marginTop: 16, textAlign: "right" }}>
          {bill.transport > 0 && (
            <div>Transport: ₹{parseFloat(bill.transport).toFixed(2)}</div>
          )}
          {bill.discount > 0 && (
            <div>Discount: -₹{parseFloat(bill.discount).toFixed(2)}</div>
          )}
          {bill.advance > 0 && (
            <div>Advance: -₹{parseFloat(bill.advance).toFixed(2)}</div>
          )}
          <div
            style={{
              fontSize: "1.15rem",
              fontWeight: 700,
              color: "#2e7d32",
              marginTop: 8,
            }}
          >
            Grand Total: ₹{parseFloat(bill.grand_total).toFixed(2)}
          </div>
          {paidAmount > 0 && (
            <div style={{ color: "#2e7d32", marginTop: 4 }}>
              Paid: ₹{paidAmount.toFixed(2)}
            </div>
          )}
          {bill.status !== "paid" && (
            <div style={{ fontWeight: 700, color: "#c62828", marginTop: 4 }}>
              Balance Due: ₹{balanceDue.toFixed(2)}
            </div>
          )}
          {bill.status === "paid" && (
            <div style={{ fontWeight: 700, color: "#2e7d32", marginTop: 4 }}>
              ✓ PAID IN FULL
            </div>
          )}
          <div style={{ fontSize: "0.8rem", color: "#666", marginTop: 4 }}>
            {numberToWords(bill.grand_total)} Rupees Only
          </div>
        </div>
      </div>
    </div>
  );
}
