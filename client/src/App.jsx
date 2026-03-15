import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import NewBill from "./pages/NewBill";
import BillsList from "./pages/BillsList";
import BillDetail from "./pages/BillDetail";
import Pending from "./pages/Pending";
import CustomerHistory from "./pages/CustomerHistory";
import "./index.css";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <nav className="nav">
        <span className="nav-brand">🌿 Sarthak Nursery</span>
        <NavLink to="/" end>
          New Bill
        </NavLink>
        <NavLink to="/bills">All Bills</NavLink>
        <NavLink to="/pending">Pending Amounts</NavLink>
        <NavLink to="/customer-history">Customer History</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<NewBill />} />
        <Route path="/bills" element={<BillsList />} />
        <Route path="/bills/:id" element={<BillDetail />} />
        <Route path="/pending" element={<Pending />} />
        <Route path="/customer-history" element={<CustomerHistory />} />
      </Routes>
    </BrowserRouter>
  );
}
