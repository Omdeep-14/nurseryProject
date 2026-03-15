import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { api } from "../utils/api";
import { formatDate } from "../utils/helpers";

export default function CustomerHistory() {
  const [mobile, setMobile] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  async function search() {
    if (!mobile.trim()) return;
    setLoading(true);
    try {
      const result = await api.getCustomerHistory(mobile.trim());
      setData(result);
    } catch (e) {
      toast.error("Customer not found");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  const statusClass = {
    paid: "badge-paid",
    partial: "badge-partial",
    pending: "badge-pending",
  };

  return (
    <div className="page">
      <button
        className="btn btn-gray"
        style={{ marginBottom: 16 }}
        onClick={() => nav(-1)}
      >
        ← Back
      </button>

      <h2 style={{ marginBottom: 16 }}>Customer History</h2>

      {/* Search */}
      <div
        className="card"
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <input
          type="text"
          placeholder="Enter customer mobile number"
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
          style={{
            padding: "8px 12px",
            border: "1.5px solid #ddd",
            borderRadius: 6,
            flex: 1,
          }}
        />
        <button className="btn btn-green" onClick={search} disabled={loading}>
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      {data && (
        <>
          {/* Customer info */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>
              {data.customer.name}
            </div>
            <div style={{ color: "#666" }}>📞 {data.customer.mobile}</div>
            {data.customer.address && (
              <div style={{ color: "#666", fontSize: "0.9rem" }}>
                {data.customer.address}
              </div>
            )}
          </div>

          {/* Summary cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 12,
              marginBottom: 20,
            }}
          >
            <div className="card" style={{ textAlign: "center" }}>
              <div
                style={{ fontSize: "0.8rem", color: "#888", marginBottom: 4 }}
              >
                Total Billed
              </div>
              <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                ₹{parseFloat(data.summary.totalBilled).toFixed(2)}
              </div>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div
                style={{ fontSize: "0.8rem", color: "#888", marginBottom: 4 }}
              >
                Total Paid
              </div>
              <div
                style={{
                  fontSize: "1.2rem",
                  fontWeight: 700,
                  color: "#2e7d32",
                }}
              >
                ₹{parseFloat(data.summary.totalPaid).toFixed(2)}
              </div>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div
                style={{ fontSize: "0.8rem", color: "#888", marginBottom: 4 }}
              >
                Total Pending
              </div>
              <div
                style={{
                  fontSize: "1.2rem",
                  fontWeight: 700,
                  color: data.summary.totalPending > 0 ? "#c62828" : "#2e7d32",
                }}
              >
                ₹{parseFloat(data.summary.totalPending).toFixed(2)}
              </div>
            </div>
            <div className="card" style={{ textAlign: "center" }}>
              <div
                style={{ fontSize: "0.8rem", color: "#888", marginBottom: 4 }}
              >
                Total Bills
              </div>
              <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                {data.summary.billCount}
              </div>
            </div>
          </div>

          {/* Bills list */}
          <h3 style={{ marginBottom: 10 }}>Bills</h3>
          <div
            className="card"
            style={{ marginBottom: 20, padding: 0, overflow: "hidden" }}
          >
            <table className="item-table" style={{ width: "100%", margin: 0 }}>
              <thead>
                <tr>
                  <th>Bill #</th>
                  <th>Date</th>
                  <th>Grand Total</th>
                  <th>Paid</th>
                  <th>Pending</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.bills.map((b) => {
                  const pending =
                    parseFloat(b.grand_total) - parseFloat(b.paid_amount || 0);
                  return (
                    <tr key={b.id}>
                      <td>#{b.id}</td>
                      <td>{formatDate(b.bill_date)}</td>
                      <td>₹{parseFloat(b.grand_total).toFixed(2)}</td>
                      <td style={{ color: "#2e7d32" }}>
                        ₹{parseFloat(b.paid_amount || 0).toFixed(2)}
                      </td>
                      <td
                        style={{ color: pending > 0 ? "#c62828" : "#2e7d32" }}
                      >
                        ₹{pending.toFixed(2)}
                      </td>
                      <td>
                        <span className={`badge ${statusClass[b.status]}`}>
                          {b.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-gray"
                          style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                          onClick={() => nav(`/bills/${b.id}`)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Payment logs */}
          <h3 style={{ marginBottom: 10 }}>Payment History</h3>
          {data.paymentLogs.length === 0 ? (
            <div className="card" style={{ color: "#888" }}>
              No payments recorded yet.
            </div>
          ) : (
            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table
                className="item-table"
                style={{ width: "100%", margin: 0 }}
              >
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Bill #</th>
                    <th>Amount Paid</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {data.paymentLogs.map((log) => (
                    <tr key={log.id}>
                      <td>{new Date(log.paid_on).toLocaleString("en-IN")}</td>
                      <td>#{log.bill_no}</td>
                      <td style={{ color: "#2e7d32", fontWeight: 700 }}>
                        ₹{parseFloat(log.amount).toFixed(2)}
                      </td>
                      <td style={{ color: "#888" }}>{log.note || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
