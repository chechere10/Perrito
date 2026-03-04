import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { jsPDF } from "jspdf";
import path from "path";
import fs from "fs";

function formatCOP(amount: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDateTimeCO(date: Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function formatDateCO(date: Date): string {
  return new Intl.DateTimeFormat("es-CO", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

const methodLabels: Record<string, string> = {
  CASH: "Efectivo",
  TRANSFER: "Transferencia",
  CARD_ONLINE: "Tarjeta / Online",
  OTHER: "Otro",
};

// ── Color palette ───────────────────────────────────
const COLORS = {
  primary: [13, 71, 161] as const,       // Deep professional blue
  primaryLight: [227, 242, 253] as const, // Very light blue
  primaryMid: [100, 181, 246] as const,   // Mid blue
  accent: [0, 137, 123] as const,         // Teal accent
  accentLight: [224, 242, 241] as const,  // Light teal
  dark: [33, 33, 33] as const,            // Near black
  text: [55, 65, 81] as const,            // Gray-700
  textLight: [107, 114, 128] as const,    // Gray-500
  muted: [156, 163, 175] as const,        // Gray-400
  border: [209, 213, 219] as const,       // Gray-300
  bgLight: [249, 250, 251] as const,      // Gray-50
  white: [255, 255, 255] as const,
  green: [5, 150, 105] as const,          // Emerald-600
  greenLight: [236, 253, 245] as const,   // Emerald-50
  greenBg: [209, 250, 229] as const,      // Emerald-100
  red: [220, 38, 38] as const,            // Red-600
  redLight: [254, 242, 242] as const,     // Red-50
  redBg: [254, 226, 226] as const,        // Red-100
  amber: [217, 119, 6] as const,          // Amber-600
  gold: [180, 83, 9] as const,            // Amber-700
};

function setColor(doc: jsPDF, color: readonly [number, number, number], type: "text" | "fill" | "draw" = "text") {
  if (type === "text") doc.setTextColor(color[0], color[1], color[2]);
  else if (type === "fill") doc.setFillColor(color[0], color[1], color[2]);
  else doc.setDrawColor(color[0], color[1], color[2]);
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ paymentId: string }> }
) {
  const { paymentId } = await params;

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      reservation: {
        include: {
          client: { select: { fullName: true, document: true, phone: true } },
          trip: {
            select: {
              name: true,
              destination: true,
              departureDate: true,
              returnDate: true,
              type: true,
            },
          },
        },
      },
    },
  });

  if (!payment) {
    return NextResponse.json({ error: "Pago no encontrado" }, { status: 404 });
  }

  const res = payment.reservation;
  const client = res.client;
  const trip = res.trip;

  const agreedPrice = Number(res.agreedPrice);
  const totalPaid = Number(res.totalPaid);
  const remainingBalance = Number(res.remainingBalance);
  const paymentAmount = Number(payment.amount);
  const progressPercent = agreedPrice > 0 ? Math.round((totalPaid / agreedPrice) * 100) : 0;

  // ── Load logo based on trip type ──────────────────
  const isNational = trip.type === "NATIONAL";
  const logoFileName = isNational ? "Nacional.jpg" : "Internacional.jpeg";
  const logoPath = path.join(process.cwd(), "public", logoFileName);
  let logoBase64: string | null = null;
  try {
    const logoBuffer = fs.readFileSync(logoPath);
    logoBase64 = logoBuffer.toString("base64");
  } catch {
    // Logo not found — continue without it
  }

  const tripTypeLabel = isNational ? "Nacional" : "Internacional";

  // ── Build PDF ─────────────────────────────────────
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentW = pageW - margin * 2;
  let y = 0;

  // ═══════════════════════════════════════════════════
  // ── TOP COLORED STRIP ─────────────────────────────
  // ═══════════════════════════════════════════════════
  setColor(doc, COLORS.primary, "fill");
  doc.rect(0, 0, pageW, 5, "F");

  // ═══════════════════════════════════════════════════
  // ── LOGO SECTION (large, centered) ────────────────
  // ═══════════════════════════════════════════════════
  y = 12;

  if (logoBase64) {
    const logoW = 52;
    const logoH = 52;
    const logoX = (pageW - logoW) / 2;

    // Circular white background behind logo
    setColor(doc, COLORS.bgLight, "fill");
    doc.circle(pageW / 2, y + logoH / 2, logoH / 2 + 2, "F");

    // Subtle ring
    setColor(doc, COLORS.primaryMid, "draw");
    doc.setLineWidth(0.6);
    doc.circle(pageW / 2, y + logoH / 2, logoH / 2 + 3, "S");

    doc.addImage(
      `data:image/jpeg;base64,${logoBase64}`,
      "JPEG",
      logoX,
      y,
      logoW,
      logoH
    );
    y += logoH + 6;
  } else {
    y += 10;
  }

  // ── Company name ──────────────────────────────────
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  setColor(doc, COLORS.primary, "text");
  doc.text("OPEN VIAJES", pageW / 2, y, { align: "center" });
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  setColor(doc, COLORS.textLight, "text");
  doc.text(`${tripTypeLabel} · Máximo Entretenimiento`, pageW / 2, y, { align: "center" });
  y += 4;

  // ── Decorative line under company name ────────────
  const lineHalfW = 30;
  setColor(doc, COLORS.primary, "draw");
  doc.setLineWidth(0.8);
  doc.line(pageW / 2 - lineHalfW, y, pageW / 2 + lineHalfW, y);

  // Small diamond in the middle
  const dY = y;
  setColor(doc, COLORS.primary, "fill");
  doc.triangle(
    pageW / 2, dY - 1.5,
    pageW / 2 + 1.5, dY,
    pageW / 2, dY + 1.5,
    "F"
  );
  doc.triangle(
    pageW / 2, dY - 1.5,
    pageW / 2 - 1.5, dY,
    pageW / 2, dY + 1.5,
    "F"
  );

  y += 8;

  // ═══════════════════════════════════════════════════
  // ── DOCUMENT TITLE BAR ────────────────────────────
  // ═══════════════════════════════════════════════════
  setColor(doc, COLORS.primary, "fill");
  doc.roundedRect(margin, y, contentW, 14, 2, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  setColor(doc, COLORS.white, "text");
  doc.text("COMPROBANTE DE ABONO", margin + 8, y + 9);

  // Reference on right
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text(payment.reference || paymentId.slice(0, 16).toUpperCase(), pageW - margin - 8, y + 6, { align: "right" });

  // Trip type badge
  const badgeText = tripTypeLabel.toUpperCase();
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  const badgeW = doc.getTextWidth(badgeText) + 8;
  const badgeX = pageW - margin - 8 - badgeW / 2;
  const badgeY = y + 8.5;

  setColor(doc, COLORS.white, "fill");
  doc.roundedRect(badgeX - badgeW / 2, badgeY - 3, badgeW, 5.5, 1.2, 1.2, "F");
  setColor(doc, COLORS.primary, "text");
  doc.text(badgeText, badgeX, badgeY + 0.8, { align: "center" });

  y += 20;

  // ── Date row ──────────────────────────────────────
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  setColor(doc, COLORS.textLight, "text");
  doc.text("Fecha de emisión:", margin, y);
  doc.setFont("helvetica", "bold");
  setColor(doc, COLORS.dark, "text");
  doc.text(formatDateTimeCO(payment.paymentDate), margin + 34, y);
  y += 7;

  // ═══════════════════════════════════════════════════
  // ── TWO-COLUMN: CLIENT + TRIP ─────────────────────
  // ═══════════════════════════════════════════════════
  const colW = (contentW - 6) / 2;
  const sectionH = 38;

  // ── Client card ───────────────────────────────────
  // Background
  setColor(doc, COLORS.bgLight, "fill");
  doc.roundedRect(margin, y, colW, sectionH, 2, 2, "F");
  // Left accent bar
  setColor(doc, COLORS.primary, "fill");
  doc.roundedRect(margin, y, 2.5, sectionH, 1, 1, "F");

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  setColor(doc, COLORS.primary, "text");
  doc.text("DATOS DEL CLIENTE", margin + 8, y + 7);

  // Underline
  setColor(doc, COLORS.border, "draw");
  doc.setLineWidth(0.3);
  doc.line(margin + 8, y + 9, margin + colW - 6, y + 9);

  // Data
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  setColor(doc, COLORS.text, "text");

  const clientDataY = y + 15;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setColor(doc, COLORS.textLight, "text");
  doc.text("NOMBRE", margin + 8, clientDataY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  setColor(doc, COLORS.dark, "text");
  doc.text(client.fullName, margin + 8, clientDataY + 4.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setColor(doc, COLORS.textLight, "text");
  doc.text("DOCUMENTO", margin + 8, clientDataY + 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  setColor(doc, COLORS.dark, "text");
  doc.text(client.document, margin + 8, clientDataY + 15.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setColor(doc, COLORS.textLight, "text");
  doc.text("TELÉFONO", margin + 8 + (colW - 14) / 2, clientDataY + 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  setColor(doc, COLORS.dark, "text");
  doc.text(client.phone, margin + 8 + (colW - 14) / 2, clientDataY + 15.5);

  // ── Trip card ─────────────────────────────────────
  const tripColX = margin + colW + 6;
  setColor(doc, COLORS.bgLight, "fill");
  doc.roundedRect(tripColX, y, colW, sectionH, 2, 2, "F");
  // Left accent bar
  setColor(doc, COLORS.accent, "fill");
  doc.roundedRect(tripColX, y, 2.5, sectionH, 1, 1, "F");

  // Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  setColor(doc, COLORS.accent, "text");
  doc.text("INFORMACIÓN DEL VIAJE", tripColX + 8, y + 7);

  // Underline
  setColor(doc, COLORS.border, "draw");
  doc.setLineWidth(0.3);
  doc.line(tripColX + 8, y + 9, tripColX + colW - 6, y + 9);

  // Data
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setColor(doc, COLORS.textLight, "text");
  doc.text("DESTINO", tripColX + 8, clientDataY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  setColor(doc, COLORS.dark, "text");
  doc.text(`${trip.name}`, tripColX + 8, clientDataY + 4.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setColor(doc, COLORS.textLight, "text");
  doc.text("RUTA", tripColX + 8, clientDataY + 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  setColor(doc, COLORS.dark, "text");
  doc.text(trip.destination, tripColX + 8, clientDataY + 15.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  setColor(doc, COLORS.textLight, "text");
  doc.text("FECHAS", tripColX + 8, clientDataY + 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  setColor(doc, COLORS.dark, "text");
  doc.text(
    `${formatDateCO(trip.departureDate)} — ${formatDateCO(trip.returnDate)}`,
    tripColX + 8,
    clientDataY + 26.5
  );

  y += sectionH + 8;

  // ═══════════════════════════════════════════════════
  // ── PAYMENT DETAIL TABLE ──────────────────────────
  // ═══════════════════════════════════════════════════
  // Section header with icon-like accent
  setColor(doc, COLORS.primary, "fill");
  doc.roundedRect(margin, y, 3, 7, 1, 1, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  setColor(doc, COLORS.dark, "text");
  doc.text("DETALLE DEL ABONO", margin + 7, y + 5.5);
  y += 12;

  // Table header
  setColor(doc, COLORS.primary, "fill");
  doc.roundedRect(margin, y, contentW, 9, 1.5, 1.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  setColor(doc, COLORS.white, "text");
  doc.text("CONCEPTO", margin + 6, y + 6);
  doc.text("VALOR", pageW - margin - 6, y + 6, { align: "right" });
  y += 12;

  // Rows
  const rows = [
    { label: "Monto del abono", value: formatCOP(paymentAmount), highlight: true },
    { label: "Método de pago", value: methodLabels[payment.method] || payment.method, highlight: false },
    { label: "Referencia", value: payment.reference || "—", highlight: false },
  ];

  if (payment.notes) {
    rows.push({ label: "Notas", value: payment.notes, highlight: false });
  }

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    // Alternating row background
    if (i % 2 === 0) {
      setColor(doc, COLORS.bgLight, "fill");
      doc.rect(margin, y - 3.5, contentW, 8, "F");
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    setColor(doc, COLORS.text, "text");
    doc.text(row.label, margin + 6, y);

    if (row.highlight) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      setColor(doc, COLORS.green, "text");
    } else {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      setColor(doc, COLORS.dark, "text");
    }
    doc.text(row.value, pageW - margin - 6, y, { align: "right" });
    y += 8;
  }

  // Bottom border of table
  setColor(doc, COLORS.border, "draw");
  doc.setLineWidth(0.3);
  doc.line(margin, y, margin + contentW, y);
  y += 10;

  // ═══════════════════════════════════════════════════
  // ── FINANCIAL SUMMARY ─────────────────────────────
  // ═══════════════════════════════════════════════════
  setColor(doc, COLORS.accent, "fill");
  doc.roundedRect(margin, y, 3, 7, 1, 1, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  setColor(doc, COLORS.dark, "text");
  doc.text("RESUMEN FINANCIERO", margin + 7, y + 5.5);
  y += 14;

  const boxW = (contentW - 10) / 3;
  const boxH = 32;

  // Box 1: Agreed Price ─────────────────
  setColor(doc, COLORS.primaryLight, "fill");
  doc.roundedRect(margin, y, boxW, boxH, 3, 3, "F");
  // Top accent
  setColor(doc, COLORS.primary, "fill");
  doc.roundedRect(margin, y, boxW, 3, 3, 3, "F");
  doc.rect(margin, y + 1.5, boxW, 1.5, "F"); // fill bottom corners

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  setColor(doc, COLORS.primary, "text");
  doc.text("PRECIO ACORDADO", margin + boxW / 2, y + 12, { align: "center" });

  doc.setFontSize(14);
  setColor(doc, COLORS.dark, "text");
  doc.text(formatCOP(agreedPrice), margin + boxW / 2, y + 23, { align: "center" });

  // Box 2: Total Paid ───────────────────
  const box2X = margin + boxW + 5;
  setColor(doc, COLORS.greenLight, "fill");
  doc.roundedRect(box2X, y, boxW, boxH, 3, 3, "F");
  setColor(doc, COLORS.green, "fill");
  doc.roundedRect(box2X, y, boxW, 3, 3, 3, "F");
  doc.rect(box2X, y + 1.5, boxW, 1.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  setColor(doc, COLORS.green, "text");
  doc.text("TOTAL PAGADO", box2X + boxW / 2, y + 12, { align: "center" });

  doc.setFontSize(14);
  doc.text(formatCOP(totalPaid), box2X + boxW / 2, y + 23, { align: "center" });

  // Box 3: Remaining ────────────────────
  const box3X = margin + (boxW + 5) * 2;
  setColor(doc, COLORS.redLight, "fill");
  doc.roundedRect(box3X, y, boxW, boxH, 3, 3, "F");
  setColor(doc, COLORS.red, "fill");
  doc.roundedRect(box3X, y, boxW, 3, 3, 3, "F");
  doc.rect(box3X, y + 1.5, boxW, 1.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  setColor(doc, COLORS.red, "text");
  doc.text("SALDO PENDIENTE", box3X + boxW / 2, y + 12, { align: "center" });

  doc.setFontSize(14);
  doc.text(formatCOP(remainingBalance), box3X + boxW / 2, y + 23, { align: "center" });

  y += boxH + 8;

  // ═══════════════════════════════════════════════════
  // ── PROGRESS BAR ──────────────────────────────────
  // ═══════════════════════════════════════════════════
  const barH = 8;

  // Background track
  setColor(doc, [233, 236, 239] as const, "fill");
  doc.roundedRect(margin, y, contentW, barH, 4, 4, "F");

  // Filled portion
  const barColor = progressPercent >= 100
    ? COLORS.green
    : progressPercent >= 50
      ? COLORS.primary
      : COLORS.amber;
  setColor(doc, barColor, "fill");
  const progressW = Math.max(4, (contentW * Math.min(progressPercent, 100)) / 100);
  doc.roundedRect(margin, y, progressW, barH, 4, 4, "F");

  // Percentage text inside bar
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  setColor(doc, COLORS.white, "text");
  if (progressW > 20) {
    doc.text(`${progressPercent}%`, margin + progressW - 4, y + 5.5, { align: "right" });
  }

  // Label below
  doc.setFontSize(8);
  setColor(doc, COLORS.textLight, "text");
  doc.text(`${progressPercent}% del total pagado`, pageW / 2, y + barH + 5, { align: "center" });

  y += barH + 14;

  // ═══════════════════════════════════════════════════
  // ── FOOTER ────────────────────────────────────────
  // ═══════════════════════════════════════════════════
  // Footer separator
  setColor(doc, COLORS.primary, "draw");
  doc.setLineWidth(0.5);
  doc.line(margin, pageH - 25, margin + contentW, pageH - 25);

  // Thin teal line below
  setColor(doc, COLORS.accent, "draw");
  doc.setLineWidth(0.3);
  doc.line(margin, pageH - 24, margin + contentW, pageH - 24);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  setColor(doc, COLORS.muted, "text");
  doc.text(
    "Este comprobante es un documento informativo generado por el sistema de OPEN Viajes.",
    pageW / 2,
    pageH - 18,
    { align: "center" }
  );
  doc.text(
    `Generado el ${formatDateTimeCO(new Date())}`,
    pageW / 2,
    pageH - 13,
    { align: "center" }
  );

  // Bottom colored strip
  setColor(doc, COLORS.primary, "fill");
  doc.rect(0, pageH - 5, pageW, 5, "F");

  // ── Output ────────────────────────────────────────
  const pdfBuffer = doc.output("arraybuffer");

  const fileName = `Comprobante_${payment.reference || paymentId.slice(0, 8)}.pdf`;

  return new NextResponse(pdfBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${fileName}"`,
    },
  });
}
