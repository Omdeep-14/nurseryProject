import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { formatDate } from '../utils/helpers';

export default function BillsList() {
  const [bills, setBills] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    if (search.trim().length > 1) {
      setLoading(true);
      api.searchBills(search.trim())
        .then(data => { setBills(data); setTotal(data.length); })
        .finally(() => setLoading(false));
    } else if (search === '') {
      setLoading(true);
      api.getBills(page)
        .then(data => { setBills(data.bills); setTotal(data.total); })
        .finally(() => setLoading(false));
    }
  }, [search, page]);

  const totalPages = Math.ceil(total / 20);

  const statusClass = { paid: 'badge-paid', partial: 'badge-partial', pending: 'badge-pending' };

  return (
    <div className="page">
      <div className="page-title">All Bills</div>

      <div className="search-bar">
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by customer name or mobile number…"
        />
        {search && <button className="btn btn-gray" onClick={() => setSearch('')}>Clear</button>}
      </div>

      <div className="card" style={{padding:0, overflow:'hidden'}}>
        <table className="item-table">
          <thead>
            <tr>
              <th>Bill #</th>
              <th>Customer</th>
              <th>Mobile</th>
              <th>Date</th>
              <th>Grand Total</th>
              <th>Paid</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={7} style={{textAlign:'center', padding:24, color:'#888'}}>Loading…</td></tr>
            )}
            {!loading && bills.length === 0 && (
              <tr><td colSpan={7} style={{textAlign:'center', padding:24, color:'#aaa'}}>No bills found</td></tr>
            )}
            {bills.map(bill => (
              <tr key={bill.id}
                style={{cursor:'pointer'}}
                onClick={() => nav(`/bills/${bill.id}`)}
              >
                <td><strong>#{bill.id}</strong></td>
                <td>{bill.customer_name}</td>
                <td>{bill.mobile}</td>
                <td>{formatDate(bill.bill_date)}</td>
                <td><strong>₹{parseFloat(bill.grand_total).toFixed(2)}</strong></td>
                <td>₹{parseFloat(bill.paid_amount).toFixed(2)}</td>
                <td><span className={`badge ${statusClass[bill.status]}`}>{bill.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!search && totalPages > 1 && (
        <div style={{display:'flex', gap:8, justifyContent:'center', marginTop:20}}>
          <button className="btn btn-gray btn-sm" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1}>← Prev</button>
          <span style={{lineHeight:'30px', color:'#666'}}>Page {page} / {totalPages}</span>
          <button className="btn btn-gray btn-sm" onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page===totalPages}>Next →</button>
        </div>
      )}
    </div>
  );
}
