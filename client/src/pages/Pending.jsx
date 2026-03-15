import { useEffect, useState } from 'react';
import { api } from '../utils/api';

export default function Pending() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getPending().then(setRows).finally(() => setLoading(false));
  }, []);

  const totalPending = rows.reduce((s, r) => s + parseFloat(r.pending_amount), 0);

  return (
    <div className="page">
      <div className="page-title">Pending Amounts</div>

      {/* Summary */}
      <div className="card" style={{background:'#ffebee', border:'1px solid #ffcdd2', marginBottom:20}}>
        <div style={{fontSize:'1.5rem', fontWeight:700, color:'#c62828'}}>
          ₹{totalPending.toFixed(2)}
        </div>
        <div style={{color:'#b71c1c', marginTop:4}}>Total outstanding across {rows.length} customers</div>
      </div>

      <div className="card" style={{padding:0, overflow:'hidden'}}>
        <table className="item-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Mobile</th>
              <th>Bills</th>
              <th>Total Billed</th>
              <th>Total Paid</th>
              <th>Pending</th>
              <th>WhatsApp</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={7} style={{textAlign:'center', padding:24, color:'#888'}}>Loading…</td></tr>
            )}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={7} style={{textAlign:'center', padding:24, color:'#4caf50'}}>🎉 All bills are paid!</td></tr>
            )}
            {rows.map((row, idx) => {
              const pendingAmt = parseFloat(row.pending_amount);
              const msg = encodeURIComponent(
                `🌿 Sarthak Nursery\nHello ${row.name}, your pending amount is ₹${pendingAmt.toFixed(2)}.\nPlease clear your dues at your earliest convenience.\nThank you!`
              );
              return (
                <tr key={idx} style={{background: pendingAmt > 5000 ? '#fff3f3' : 'inherit'}}>
                  <td><strong>{row.name}</strong></td>
                  <td>{row.mobile}</td>
                  <td style={{textAlign:'center'}}>{row.bill_count}</td>
                  <td>₹{parseFloat(row.total_billed).toFixed(2)}</td>
                  <td>₹{parseFloat(row.total_paid).toFixed(2)}</td>
                  <td style={{color:'#c62828', fontWeight:700}}>₹{pendingAmt.toFixed(2)}</td>
                  <td>
                    <a
                      href={`https://wa.me/${row.mobile}?text=${msg}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-orange btn-sm"
                      style={{textDecoration:'none'}}
                    >
                      📱 Remind
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
