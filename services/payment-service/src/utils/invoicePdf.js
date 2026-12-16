import PDFDocument from 'pdfkit';

export function buildInvoicePdfBuffer(invoice, payment) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'A4' });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.rect(0, 0, doc.page.width, 96).fill('#071C42');
    doc.fillColor('#F5C928').fontSize(20).font('Helvetica-Bold').text('SAFETRUE', 48, 28);
    doc
      .fillColor('#FFFFFF')
      .fontSize(10)
      .font('Helvetica')
      .text('SAFETRUE Security & Consultancy Pvt. Ltd.', 48, 54)
      .text('Charampa, Bhadrak, Odisha, 756101, India | Tel: 9205535973 / 8260543220', 48, 69);

    doc.fillColor('#071C42').fontSize(16).font('Helvetica-Bold').text('PAYMENT RECEIPT & TAX INVOICE', 48, 120);

    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#334155')
      .text(`Invoice Number: ${invoice.invoiceNumber}`, 48, 152)
      .text(`Issued Date: ${new Date(invoice.issuedAt).toISOString().slice(0, 10)}`, 48, 168)
      .text(`Transaction Ref: ${payment?.transactionRef || '-'}`, 48, 184)
      .text(`Provider Payment ID: ${payment?.providerPaymentId || '-'}`, 48, 200)
      .text(`Booking ID: ${invoice.bookingId}`, 330, 152)
      .text(`Customer: ${invoice.customerSnapshot?.name || invoice.customerId}`, 330, 168)
      .text(`Status: ${invoice.status}`, 330, 184);

    doc.moveTo(48, 225).lineTo(547, 225).strokeColor('#CBD5E1').stroke();

    // Line items
    let y = 242;
    doc.font('Helvetica-Bold').fillColor('#071C42').text('Description', 48, y);
    doc.text('Qty', 360, y, { width: 50, align: 'right' });
    doc.text('Amount (INR)', 420, y, { width: 120, align: 'right' });
    y += 20;

    doc.font('Helvetica').fillColor('#1E293B');
    for (const item of invoice.lineItems || []) {
      doc.text(item.description || 'Security Service', 48, y, { width: 300 });
      doc.text(String(item.quantity || 1), 360, y, { width: 50, align: 'right' });
      doc.text(Number(item.unitPrice || 0).toFixed(2), 420, y, { width: 120, align: 'right' });
      y += 22;
    }

    doc.moveTo(48, y + 8).lineTo(547, y + 8).strokeColor('#CBD5E1').stroke();
    y += 24;

    doc
      .fontSize(10)
      .text(`Subtotal: INR ${Number(invoice.subtotal).toFixed(2)}`, 340, y, { width: 200, align: 'right' });
    y += 18;
    doc.text(`Tax (GST): INR ${Number(invoice.taxAmount).toFixed(2)}`, 340, y, { width: 200, align: 'right' });
    y += 18;
    if (invoice.discountAmount > 0) {
      doc.text(`Discount: -INR ${Number(invoice.discountAmount).toFixed(2)}`, 340, y, {
        width: 200,
        align: 'right',
      });
      y += 18;
    }

    doc
      .fontSize(12)
      .font('Helvetica-Bold')
      .fillColor('#071C42')
      .text(`Total Paid: INR ${Number(invoice.totalAmount).toFixed(2)}`, 340, y + 4, {
        width: 200,
        align: 'right',
      });

    doc
      .fontSize(8)
      .font('Helvetica')
      .fillColor('#64748B')
      .text(
        'This is a computer-generated receipt issued by SAFETRUE Security & Consultancy Pvt. Ltd. (Your Trust, Our Responsibility.)',
        48,
        750,
        { align: 'center', width: 500 }
      );

    doc.end();
  });
}
