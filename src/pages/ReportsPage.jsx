import { ChartColumnIcon } from "lucide-react";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import DashboardLayout from "../components/DashboardLayout";

function ReportsPage() {
  return (
    <DashboardLayout title="Reports" footerNote="Reporting and analytics panel">
      <Empty className="border bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ChartColumnIcon />
          </EmptyMedia>
          <EmptyTitle>Reports</EmptyTitle>
          <EmptyDescription>
            Reporting content can be added here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </DashboardLayout>
  );
}

export default ReportsPage;
