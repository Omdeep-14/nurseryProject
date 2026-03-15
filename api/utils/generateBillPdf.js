import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PDFS_DIR = path.join(__dirname, "../public/bills");

// Create folder if it doesn't exist
if (!fs.existsSync(PDFS_DIR)) fs.mkdirSync(PDFS_DIR, { recursive: true });

export function generateBillPdf(bill) {
  return new Promise((resolve, reject) => {
    const filename = `bill-${bill.bill_id}-${Date.now()}.pdf`;
    const filepath = path.join(PDFS_DIR, filename);
    const doc = new PDFDocument({ margin: 50 });
    const stream = fs.createWriteStream(filepath);

    doc.pipe(stream);

    // Header
    doc
      .fontSize(22)
      .font("Helvetica-Bold")
      .text("Sarthak Nursery", { align: "center" });
    doc
      .fontSize(10)
      .font("Helvetica")
      .fillColor("#666")
      .text("Plants | Seeds | Fertilizers", { align: "center" });
    doc.moveDown(0.5);

    // Divider
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke("#ccc");
    doc.moveDown(0.5);

    // Bill info
    doc
      .fillColor("#000")
      .fontSize(11)
      .font("Helvetica-Bold")
      .text(`Bill #${bill.bill_id}`, 50);
    doc
      .font("Helvetica")
      .fontSize(10)
      .text(
        `Date: ${new Date(bill.bill_date || Date.now()).toLocaleDateString("en-IN")}`,
        50,
      )
      .text(`Customer: ${bill.customer.name}`, 50)
      .text(`Mobile: ${bill.customer.mobile}`, 50);

    if (bill.customer.address) {
      doc.text(`Address: ${bill.customer.address}`, 50);
    }

    doc.moveDown(0.5);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke("#ccc");
    doc.moveDown(0.5);

    // Table header
    const col = { item: 50, price: 300, qty: 390, total: 470 };
    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("Item", col.item, doc.y)
      .text("Price", col.price, doc.y - 12)
      .text("Qty", col.qty, doc.y - 12)
      .text("Total", col.total, doc.y - 12);

    doc.moveDown(0.3);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke("#eee");
    doc.moveDown(0.3);

    // Items
    doc.font("Helvetica").fontSize(10);
    for (const item of bill.items) {
      const y = doc.y;
      doc
        .text(item.name, col.item, y, { width: 230 })
        .text(`₹${item.price}`, col.price, y)
        .text(`${item.qty}`, col.qty, y)
        .text(`₹${item.total}`, col.total, y);
      doc.moveDown(0.4);
    }

    doc.moveDown(0.3);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke("#ccc");
    doc.moveDown(0.5);

    // Totals
    const right = 400;
    const addRow = (label, value, bold = false) => {
      if (bold) doc.font("Helvetica-Bold");
      else doc.font("Helvetica");
      doc
        .fontSize(10)
        .text(label, right, doc.y, { width: 100 })
        .text(`₹${value}`, col.total, doc.y - 12, { width: 80 });
      doc.moveDown(0.4);
    };

    addRow("Subtotal:", bill.subtotal);
    if (bill.transport) addRow("Transport:", bill.transport);
    if (bill.discount) addRow("Discount:", `-${bill.discount}`);
    addRow("Grand Total:", bill.grand_total, true);
    if (bill.advance) addRow("Advance:", bill.advance);
    addRow(
      "Balance Due:",
      (bill.grand_total - (bill.advance || 0)).toFixed(2),
      true,
    );

    // Notes
    if (bill.notes) {
      doc.moveDown(0.5);
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#666")
        .text(`Notes: ${bill.notes}`, 50);
    }

    doc.moveDown(1);
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#999")
      .text("Thank you for your business!", { align: "center" });

    doc.end();
    stream.on("finish", () => resolve(filename));
    stream.on("error", reject);
  });
}
