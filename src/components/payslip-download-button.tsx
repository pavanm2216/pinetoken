import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  downloadPayslipPDF,
  type PayslipDownloadData,
  type PayslipEmployee,
} from "@/lib/payslip-pdf";

export function PayslipDownloadButton({
  payslip,
  employee,
}: {
  payslip: PayslipDownloadData;
  employee: PayslipEmployee;
}) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadPayslipPDF(payslip, employee);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to download payslip.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Button variant="ghost" size="sm" disabled={downloading} onClick={() => void handleDownload()}>
      <Download className="mr-1 h-4 w-4" />
      {downloading ? "Preparing…" : "PDF"}
    </Button>
  );
}
