/** Render each A4 page in its own document, isolated from portal styles. */
export async function downloadOfferHTMLPDF(html: string, filename = "Offer-Letter.pdf"): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"), import("jspdf"),
  ]);
  const frame = document.createElement("iframe");
  frame.title = "Preparing offer letter PDF";
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;pointer-events:none;";
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("The offer letter took too long to load. Please retry.")), 20000);
      frame.onload = () => { window.clearTimeout(timer); resolve(); };
      frame.onerror = () => { window.clearTimeout(timer); reject(new Error("Unable to prepare the offer letter for download.")); };
      frame.srcdoc = html;
      document.body.appendChild(frame);
    });
    const doc = frame.contentDocument;
    if (!doc) throw new Error("Unable to access the offer letter for download.");
    await doc.fonts.ready;
    const pages = Array.from(doc.querySelectorAll<HTMLElement>(".page"));
    if (!pages.length) throw new Error("The offer letter has no pages to download.");
    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
    for (let index = 0; index < pages.length; index++) {
      const canvas = await html2canvas(pages[index], {
        scale: 1.5, useCORS: true, backgroundColor: "#ffffff",
        windowWidth: 794, windowHeight: 1123, scrollX: 0, scrollY: 0,
      });
      try {
        if (!canvas.width || !canvas.height) throw new Error(`Offer page ${index + 1} could not be rendered.`);
        if (index > 0) pdf.addPage();
        pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, 297);
      } finally {
        // Release each canvas before rendering the next page (important on mobile).
        canvas.width = 0; canvas.height = 0;
      }
    }
    await pdf.save(filename, { returnPromise: true });
  } finally {
    frame.remove();
  }
}
