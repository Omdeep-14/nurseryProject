import { useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { numberToWords } from '../utils/helpers';

const today = new Date().toISOString().split('T')[0];

function emptyItem() { return { name: '', price: '', qty: '' }; }

export default function NewBill() {
  const nav = useNavigate();
  const [customer, setCustomer] = useState({ name: '', mobile: '', address: '' });
  const [billDate, setBillDate] = useState(today);
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState(emptyItem());
  const [editIdx, setEditIdx] = useState(-1);
  const [transport, setTransport] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [advance, setAdvance] = useState(0);
  const [saving, setSaving] = useState(false);

  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const grandTotal = subtotal + Number(transport) - Number(discount) - Number(advance);

  function addOrUpdateItem() {
    const { name, price, qty } = newItem;
    if (!name || !price || !qty) return toast.error('Fill all item fields');
    const item = { name, price: parseFloat(price), qty: parseInt(qty), total: parseFloat(price) * parseInt(qty) };
    if (editIdx > -1) {
      setItems(prev => prev.map((x, i) => i === editIdx ? item : x));
      setEditIdx(-1);
    } else {
      setItems(prev => [...prev, item]);
    }
    setNewItem(emptyItem());
  }

  function startEdit(idx) {
    const i = items[idx];
    setNewItem({ name: i.name, price: i.price, qty: i.qty });
    setEditIdx(idx);
  }

  function removeItem(idx) {
    setItems(prev => prev.filter((_, i) => i !== idx));
    if (editIdx === idx) { setEditIdx(-1); setNewItem(emptyItem()); }
  }

  async function saveBill() {
    if (!customer.name || !customer.mobile) return toast.error('Customer name & mobile required');
    if (items.length === 0) return toast.error('Add at least one item');
    setSaving(true);
    try {
      const result = await api.createBill({
        customer, items, bill_date: billDate,
        transport: Number(transport), discount: Number(discount), advance: Number(advance),
        subtotal, grand_total: grandTotal
      });
      toast.success('Bill saved!');
      nav(`/bills/${result.bill_id}`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page">
      <div className="page-title">New Bill</div>

      {/* Customer */}
      <div className="card">
        <h3 style={{marginBottom:16, color:'#2e7d32'}}>Customer Details</h3>
        <div className="form-row three">
          <div className="field">
            <label>Name</label>
            <input value={customer.name} onChange={e => setCustomer(p => ({...p, name: e.target.value}))} placeholder="Customer name" />
          </div>
          <div className="field">
            <label>Mobile</label>
            <input value={customer.mobile} onChange={e => setCustomer(p => ({...p, mobile: e.target.value}))} placeholder="9XXXXXXXXX" />
          </div>
          <div className="field">
            <label>Date</label>
            <input type="date" value={billDate} onChange={e => setBillDate(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label>Address</label>
          <input value={customer.address} onChange={e => setCustomer(p => ({...p, address: e.target.value}))} placeholder="Customer address" />
        </div>
      </div>

      {/* Add Item */}
      <div className="card">
        <h3 style={{marginBottom:16, color:'#2e7d32'}}>Add Item</h3>
        <div className="form-row four" style={{alignItems:'flex-end'}}>
          <div className="field">
            <label>Item Name</label>
            <input value={newItem.name} onChange={e => setNewItem(p => ({...p, name: e.target.value}))} placeholder="Plant / product" />
          </div>
          <div className="field">
            <label>Price (₹)</label>
            <input type="number" value={newItem.price} onChange={e => setNewItem(p => ({...p, price: e.target.value}))} placeholder="0" />
          </div>
          <div className="field">
            <label>Qty</label>
            <input type="number" value={newItem.qty} onChange={e => setNewItem(p => ({...p, qty: e.target.value}))} placeholder="1" />
          </div>
          <button className="btn btn-green" onClick={addOrUpdateItem}>
            {editIdx > -1 ? 'Update' : 'Add Item'}
          </button>
        </div>

        <table className="item-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Price</th>
              <th>Qty</th>
              <th>Total</th>
              <th className="no-print">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr><td colSpan={5} style={{textAlign:'center', color:'#aaa', padding:'20px'}}>No items added yet</td></tr>
            )}
            {items.map((item, idx) => (
              <tr key={idx}>
                <td>{item.name}</td>
                <td>₹{item.price.toFixed(2)}</td>
                <td>{item.qty}</td>
                <td><strong>₹{item.total.toFixed(2)}</strong></td>
                <td>
                  <button className="btn btn-gray btn-sm" onClick={() => startEdit(idx)}>Edit</button>
                  {' '}
                  <button className="btn btn-red btn-sm" onClick={() => removeItem(idx)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals */}
      <div className="card">
        <h3 style={{marginBottom:16, color:'#2e7d32'}}>Summary</h3>
        <div className="form-row three">
          <div className="field">
            <label>Transport (₹)</label>
            <input type="number" value={transport} onChange={e => setTransport(e.target.value)} />
          </div>
          <div className="field">
            <label>Discount (₹)</label>
            <input type="number" value={discount} onChange={e => setDiscount(e.target.value)} />
          </div>
          <div className="field">
            <label>Advance (₹)</label>
            <input type="number" value={advance} onChange={e => setAdvance(e.target.value)} />
          </div>
        </div>

        <div style={{background:'#f9fbe7', borderRadius:8, padding:'16px 20px', marginBottom:20}}>
          <div style={{display:'flex', justifyContent:'space-between', marginBottom:6}}>
            <span>Subtotal</span><span>₹{subtotal.toFixed(2)}</span>
          </div>
          {Number(transport)>0 && <div style={{display:'flex', justifyContent:'space-between', marginBottom:6}}><span>Transport</span><span>+₹{Number(transport).toFixed(2)}</span></div>}
          {Number(discount)>0 && <div style={{display:'flex', justifyContent:'space-between', marginBottom:6}}><span>Discount</span><span style={{color:'#c62828'}}>-₹{Number(discount).toFixed(2)}</span></div>}
          {Number(advance)>0 && <div style={{display:'flex', justifyContent:'space-between', marginBottom:6}}><span>Advance</span><span style={{color:'#c62828'}}>-₹{Number(advance).toFixed(2)}</span></div>}
          <div style={{display:'flex', justifyContent:'space-between', fontWeight:700, fontSize:'1.1rem', color:'#2e7d32', borderTop:'2px solid #2e7d32', paddingTop:8, marginTop:8}}>
            <span>Grand Total</span><span>₹{grandTotal.toFixed(2)}</span>
          </div>
          <div style={{fontSize:'0.83rem', color:'#555', marginTop:6}}>
            {numberToWords(grandTotal)} Rupees Only
          </div>
        </div>

        <div style={{display:'flex', gap:12, flexWrap:'wrap'}}>
          <button className="btn btn-green" onClick={saveBill} disabled={saving}>
            {saving ? 'Saving...' : '💾 Save Bill'}
          </button>
        </div>
      </div>
    </div>
  );
}
