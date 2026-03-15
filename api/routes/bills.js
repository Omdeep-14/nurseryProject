import { Router } from "express";
import pool from "../config/db.js";
import { generateBillPdf } from "../utils/generateBillPdf.js";

const router = Router();

// CREATE bill
router.post("/", async (req, res) => {
  const {
    customer,
    items,
    bill_date,
    transport,
    discount,
    advance,
    subtotal,
    grand_total,
    notes,
  } = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let [[existing]] = await conn.query(
      "SELECT id FROM customers WHERE mobile = ?",
      [customer.mobile],
    );
    let customer_id;
    if (existing) {
      customer_id = existing.id;
      await conn.query("UPDATE customers SET name=?, address=? WHERE id=?", [
        customer.name,
        customer.address,
        customer_id,
      ]);
    } else {
      const [result] = await conn.query(
        "INSERT INTO customers (name, mobile, address) VALUES (?,?,?)",
        [customer.name, customer.mobile, customer.address],
      );
      customer_id = result.insertId;
    }

    const [billResult] = await conn.query(
      `INSERT INTO bills (customer_id, bill_date, transport, discount, advance, subtotal, grand_total, notes)
       VALUES (?,?,?,?,?,?,?,?)`,
      [
        customer_id,
        bill_date,
        transport || 0,
        discount || 0,
        advance || 0,
        subtotal,
        grand_total,
        notes || "",
      ],
    );
    const bill_id = billResult.insertId;

    for (const item of items) {
      await conn.query(
        "INSERT INTO bill_items (bill_id, item_name, price, qty, total) VALUES (?,?,?,?,?)",
        [bill_id, item.name, item.price, item.qty, item.total],
      );
    }

    await conn.commit();

    const pdfFilename = await generateBillPdf({
      bill_id,
      bill_date,
      customer,
      items,
      subtotal,
      grand_total,
      transport,
      discount,
      advance,
      notes,
    });
    const pdfUrl = `${process.env.BACKEND_URL}/bills-pdf/${pdfFilename}`;
    const waMessage = encodeURIComponent(
      `🌿 *Sarthak Nursery*\n📋 Bill #${bill_id}\n👤 ${customer.name}\n💰 Total: ₹${grand_total}\n\n📄 Download Bill: ${pdfUrl}\n\nThank you! 🙏`,
    );
    const phone = customer.mobile.replace(/\D/g, "");
    const waLink = `https://wa.me/91${phone}?text=${waMessage}`;

    res.json({
      success: true,
      bill_id,
      pdf_url: pdfUrl,
      whatsapp_link: waLink,
    });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ error: "Failed to save bill" });
  } finally {
    conn.release();
  }
});

// GET all bills
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const [bills] = await pool.query(
      `SELECT b.*, c.name AS customer_name, c.mobile, c.address
       FROM bills b JOIN customers c ON b.customer_id = c.id
       ORDER BY b.created_at DESC LIMIT ? OFFSET ?`,
      [limit, offset],
    );
    const [[{ total }]] = await pool.query(
      "SELECT COUNT(*) as total FROM bills",
    );
    res.json({ bills, total, page, limit });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single bill with items
router.get("/:id", async (req, res) => {
  try {
    const [[bill]] = await pool.query(
      `SELECT b.*, c.name AS customer_name, c.mobile, c.address
       FROM bills b JOIN customers c ON b.customer_id = c.id
       WHERE b.id = ?`,
      [req.params.id],
    );
    if (!bill) return res.status(404).json({ error: "Bill not found" });

    const [items] = await pool.query(
      "SELECT * FROM bill_items WHERE bill_id = ?",
      [req.params.id],
    );
    res.json({ ...bill, items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SEARCH bills
router.get("/search/:query", async (req, res) => {
  try {
    const q = `%${req.params.query}%`;
    const [bills] = await pool.query(
      `SELECT b.*, c.name AS customer_name, c.mobile, c.address
       FROM bills b JOIN customers c ON b.customer_id = c.id
       WHERE c.name LIKE ? OR c.mobile LIKE ?
       ORDER BY b.created_at DESC LIMIT 50`,
      [q, q],
    );
    res.json(bills);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET pending bills
router.get("/reports/pending", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT c.name, c.mobile, c.address,
              SUM(b.grand_total) AS total_billed,
              SUM(b.paid_amount) AS total_paid,
              SUM(b.grand_total - b.paid_amount) AS pending_amount,
              COUNT(b.id) AS bill_count
       FROM bills b JOIN customers c ON b.customer_id = c.id
       WHERE b.status != 'paid'
       GROUP BY c.id
       ORDER BY pending_amount DESC`,
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET PDF for existing bill
router.get("/:id/pdf", async (req, res) => {
  try {
    const [[bill]] = await pool.query(
      `SELECT b.*, c.name AS customer_name, c.mobile, c.address
       FROM bills b JOIN customers c ON b.customer_id = c.id
       WHERE b.id = ?`,
      [req.params.id],
    );
    if (!bill) return res.status(404).json({ error: "Bill not found" });

    const [items] = await pool.query(
      "SELECT * FROM bill_items WHERE bill_id = ?",
      [req.params.id],
    );

    const pdfFilename = await generateBillPdf({
      bill_id: bill.id,
      bill_date: bill.bill_date,
      customer: {
        name: bill.customer_name,
        mobile: bill.mobile,
        address: bill.address,
      },
      items: items.map((i) => ({
        name: i.item_name,
        price: i.price,
        qty: i.qty,
        total: i.total,
      })),
      subtotal: bill.subtotal,
      grand_total: bill.grand_total,
      transport: bill.transport,
      discount: bill.discount,
      advance: bill.advance,
      notes: bill.notes,
    });

    const pdfUrl = `${process.env.BACKEND_URL}/bills-pdf/${pdfFilename}`;
    res.json({ pdf_url: pdfUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// UPDATE payment — logs each payment with timestamp
router.patch("/:id/payment", async (req, res) => {
  try {
    const { paid_amount, note } = req.body;
    const [[bill]] = await pool.query("SELECT * FROM bills WHERE id=?", [
      req.params.id,
    ]);
    if (!bill) return res.status(404).json({ error: "Not found" });

    const previousPaid = parseFloat(bill.paid_amount || 0);
    const newPayment = parseFloat(paid_amount) - previousPaid;

    const status =
      paid_amount >= bill.grand_total
        ? "paid"
        : paid_amount > 0
          ? "partial"
          : "pending";

    await pool.query("UPDATE bills SET paid_amount=?, status=? WHERE id=?", [
      paid_amount,
      status,
      req.params.id,
    ]);

    if (newPayment > 0) {
      await pool.query(
        "INSERT INTO payment_logs (bill_id, customer_id, amount, note) VALUES (?,?,?,?)",
        [req.params.id, bill.customer_id, newPayment, note || ""],
      );
    }

    res.json({ success: true, status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// GET full history for a customer by mobile
router.get("/customer/:mobile/history", async (req, res) => {
  try {
    const [[customer]] = await pool.query(
      "SELECT * FROM customers WHERE mobile = ?",
      [req.params.mobile],
    );
    if (!customer) return res.status(404).json({ error: "Customer not found" });

    const [bills] = await pool.query(
      `SELECT b.id, b.bill_date, b.grand_total, b.paid_amount, b.status,
              b.subtotal, b.transport, b.discount, b.advance
       FROM bills b
       WHERE b.customer_id = ?
       ORDER BY b.bill_date DESC`,
      [customer.id],
    );

    const [paymentLogs] = await pool.query(
      `SELECT pl.id, pl.amount, pl.note, pl.paid_on, pl.bill_id AS bill_no
       FROM payment_logs pl
       WHERE pl.customer_id = ?
       ORDER BY pl.paid_on DESC`,
      [customer.id],
    );

    const totalBilled = bills.reduce(
      (s, b) => s + parseFloat(b.grand_total),
      0,
    );
    const totalPaid = bills.reduce(
      (s, b) => s + parseFloat(b.paid_amount || 0),
      0,
    );
    const totalPending = totalBilled - totalPaid;

    res.json({
      customer,
      summary: {
        totalBilled,
        totalPaid,
        totalPending,
        billCount: bills.length,
      },
      bills,
      paymentLogs,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
