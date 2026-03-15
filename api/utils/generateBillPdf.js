import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PDFS_DIR = path.join(__dirname, "../public/bills");

if (!fs.existsSync(PDFS_DIR)) fs.mkdirSync(PDFS_DIR, { recursive: true });

// Colors
const GREEN = "#2e7d32";
const LIGHT_GREEN = "#e8f5e9";
const DARK = "#1a1a1a";
const GRAY = "#666666";
const LIGHT_GRAY = "#f5f5f5";
const WHITE = "#ffffff";
const RED = "#c62828";

export function generateBillPdf(bill) {
  return new Promise((resolve, reject) => {
    const filename = `bill-${bill.bill_id}-${Date.now()}.pdf`;
    const filepath = path.join(PDFS_DIR, filename);
    const doc = new PDFDocument({ margin: 0, size: "A4" });
    const stream = fs.createWriteStream(filepath);

    doc.pipe(stream);

    const W = 595; // A4 width
    const MARGIN = 40;

    // ── GREEN HEADER BAND ──
    doc.rect(0, 0, W, 110).fill(GREEN);

    // Nursery name
    doc
      .fillColor(WHITE)
      .fontSize(26)
      .font("Helvetica-Bold")
      .text("🌿 Sarthak Nursery", MARGIN, 22, { width: W - MARGIN * 2 });

    // Tagline
    doc
      .fillColor("#a5d6a7")
      .fontSize(10)
      .font("Helvetica")
      .text("Plants | Seeds | Fertilizers | Landscaping", MARGIN, 56);

    // Contact info right side
    doc
      .fillColor("#c8e6c9")
      .fontSize(9)
      .text("📞 9373745366 / 9552163110", W - 220, 30, {
        width: 180,
        align: "right",
      })
      .text("📍 Kadamwakwasti Pandavdand, Pune – 412201", W - 220, 46, {
        width: 180,
        align: "right",
      });

    // INVOICE label box
    doc.rect(W - 130, 68, 90, 28).fill("#1b5e20");
    doc
      .fillColor(WHITE)
      .fontSize(12)
      .font("Helvetica-Bold")
      .text("INVOICE", W - 125, 75, { width: 80, align: "center" });

    // ── BILL META SECTION ──
    const metaY = 125;

    // Left: customer info box
    doc.rect(MARGIN, metaY, 240, 90).fill(LIGHT_GREEN).stroke("#c8e6c9");
    doc
      .fillColor(GREEN)
      .fontSize(8)
      .font("Helvetica-Bold")
      .text("BILLED TO", MARGIN + 12, metaY + 10);
    doc
      .fillColor(DARK)
      .fontSize(12)
      .font("Helvetica-Bold")
      .text(bill.customer.name, MARGIN + 12, metaY + 24);
    doc
      .fillColor(GRAY)
      .fontSize(9)
      .font("Helvetica")
      .text(`📞 ${bill.customer.mobile}`, MARGIN + 12, metaY + 42);
    if (bill.customer.address) {
      doc.text(`📍 ${bill.customer.address}`, MARGIN + 12, metaY + 56, {
        width: 210,
      });
    }

    // Right: bill details box
    doc
      .rect(W - MARGIN - 180, metaY, 180, 90)
      .fill(LIGHT_GREEN)
      .stroke("#c8e6c9");
    doc
      .fillColor(GREEN)
      .fontSize(8)
      .font("Helvetica-Bold")
      .text("BILL DETAILS", W - MARGIN - 168, metaY + 10);

    const detailY = metaY + 26;
    const labelX = W - MARGIN - 168;
    const valueX = W - MARGIN - 60;

    doc
      .fillColor(GRAY)
      .fontSize(9)
      .font("Helvetica")
      .text("Bill No:", labelX, detailY)
      .text("Date:", labelX, detailY + 16)
      .text("Status:", labelX, detailY + 32);

    doc
      .fillColor(DARK)
      .fontSize(9)
      .font("Helvetica-Bold")
      .text(`#${bill.bill_id}`, valueX, detailY, { width: 60, align: "right" })
      .text(
        new Date(bill.bill_date || Date.now()).toLocaleDateString("en-IN"),
        valueX,
        detailY + 16,
        { width: 60, align: "right" },
      );

    // Status badge
    const balance = bill.grand_total - (bill.advance || 0);
    const statusText =
      balance <= 0 ? "PAID" : bill.advance > 0 ? "PARTIAL" : "PENDING";
    const statusColor =
      balance <= 0 ? GREEN : bill.advance > 0 ? "#e65100" : RED;
    doc.rect(valueX - 10, detailY + 28, 70, 16).fill(statusColor);
    doc
      .fillColor(WHITE)
      .fontSize(8)
      .font("Helvetica-Bold")
      .text(statusText, valueX - 10, detailY + 32, {
        width: 70,
        align: "center",
      });

    // ── ITEMS TABLE ──
    const tableY = metaY + 106;
    const col = {
      no: MARGIN,
      item: MARGIN + 28,
      price: 330,
      qty: 410,
      total: 470,
    };

    // Table header
    doc.rect(MARGIN, tableY, W - MARGIN * 2, 24).fill(GREEN);
    doc
      .fillColor(WHITE)
      .fontSize(9)
      .font("Helvetica-Bold")
      .text("#", col.no + 4, tableY + 7)
      .text("ITEM DESCRIPTION", col.item, tableY + 7)
      .text("PRICE", col.price, tableY + 7)
      .text("QTY", col.qty, tableY + 7)
      .text("TOTAL", col.total, tableY + 7);

    // Table rows
    let rowY = tableY + 24;
    doc.font("Helvetica").fontSize(9);

    bill.items.forEach((item, i) => {
      const isEven = i % 2 === 0;
      doc
        .rect(MARGIN, rowY, W - MARGIN * 2, 22)
        .fill(isEven ? WHITE : LIGHT_GRAY);

      doc.fillColor(GRAY).text(`${i + 1}`, col.no + 4, rowY + 6);
      doc
        .fillColor(DARK)
        .text(item.name, col.item, rowY + 6, { width: 270 })
        .text(`₹${parseFloat(item.price).toFixed(2)}`, col.price, rowY + 6, {
          width: 70,
          align: "right",
        })
        .text(`${item.qty}`, col.qty, rowY + 6, { width: 40, align: "center" })
        .text(`₹${parseFloat(item.total).toFixed(2)}`, col.total, rowY + 6, {
          width: 65,
          align: "right",
        });

      rowY += 22;
    });

    // Table border
    doc.rect(MARGIN, tableY, W - MARGIN * 2, rowY - tableY).stroke("#c8e6c9");

    // ── TOTALS SECTION ──
    rowY += 16;
    const totalsX = W - MARGIN - 220;
    const totalsW = 220;

    const addTotalRow = (label, value, highlight = false, color = DARK) => {
      if (highlight) {
        doc.rect(totalsX, rowY, totalsW, 26).fill(GREEN);
        doc
          .fillColor(WHITE)
          .fontSize(11)
          .font("Helvetica-Bold")
          .text(label, totalsX + 12, rowY + 7, { width: 120 })
          .text(`₹${parseFloat(value).toFixed(2)}`, totalsX + 12, rowY + 7, {
            width: totalsW - 24,
            align: "right",
          });
      } else {
        doc.rect(totalsX, rowY, totalsW, 22).fill(LIGHT_GRAY);
        doc
          .fillColor(color)
          .fontSize(9)
          .font(color === RED ? "Helvetica-Bold" : "Helvetica")
          .text(label, totalsX + 12, rowY + 6, { width: 120 })
          .text(`₹${parseFloat(value).toFixed(2)}`, totalsX + 12, rowY + 6, {
            width: totalsW - 24,
            align: "right",
          });
      }
      rowY += highlight ? 26 : 22;
    };

    addTotalRow("Subtotal", bill.subtotal);
    if (bill.transport > 0) addTotalRow("Transport", bill.transport);
    if (bill.discount > 0) addTotalRow("Discount (-)", bill.discount);
    addTotalRow("Grand Total", bill.grand_total, true);
    if (bill.advance > 0) addTotalRow("Advance Paid", bill.advance);

    if (balance > 0) {
      addTotalRow("Balance Due", balance, false, RED);
    } else {
      doc.rect(totalsX, rowY, totalsW, 22).fill("#e8f5e9");
      doc
        .fillColor(GREEN)
        .fontSize(9)
        .font("Helvetica-Bold")
        .text("✓ PAID IN FULL", totalsX + 12, rowY + 6, {
          width: totalsW - 24,
          align: "center",
        });
      rowY += 22;
    }

    // Amount in words
    rowY += 12;
    doc
      .fillColor(GRAY)
      .fontSize(8)
      .font("Helvetica")
      .text(
        `Amount: ₹${parseFloat(bill.grand_total).toFixed(2)} only`,
        MARGIN,
        rowY,
        { width: W - MARGIN * 2 - 240 },
      );

    // Notes
    if (bill.notes) {
      rowY += 16;
      doc.rect(MARGIN, rowY, W - MARGIN * 2 - 240, 30).fill(LIGHT_GREEN);
      doc
        .fillColor(GREEN)
        .fontSize(8)
        .font("Helvetica-Bold")
        .text("NOTE:", MARGIN + 8, rowY + 6);
      doc
        .fillColor(DARK)
        .font("Helvetica")
        .text(bill.notes, MARGIN + 40, rowY + 6, {
          width: W - MARGIN * 2 - 280,
        });
    }

    // ── FOOTER ──
    const footerY = 780;
    doc.rect(0, footerY, W, 62).fill(GREEN);

    doc
      .fillColor("#a5d6a7")
      .fontSize(8)
      .font("Helvetica")
      .text("Thank you for choosing Sarthak Nursery!", MARGIN, footerY + 10, {
        width: W - MARGIN * 2,
        align: "center",
      });

    doc
      .fillColor(WHITE)
      .fontSize(9)
      .font("Helvetica-Bold")
      .text("Visit Again 🌱", MARGIN, footerY + 24, {
        width: W - MARGIN * 2,
        align: "center",
      });

    // Signature
    doc
      .fillColor("#c8e6c9")
      .fontSize(8)
      .font("Helvetica")
      .text("Authorized Signatory", W - 160, footerY + 10)
      .text("Sarthak Kalbhor", W - 160, footerY + 22, { oblique: true });

    doc.end();
    stream.on("finish", () => resolve(filename));
    stream.on("error", reject);
  });
}
