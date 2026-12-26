import { CalendarIcon } from "lucide-react";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import DashboardLayout from "../components/DashboardLayout";

function ReservationsPage() {
  return (
    <DashboardLayout
      title="Reservations"
      footerNote="Reservation management panel"
    >
      <Empty className="border bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarIcon />
          </EmptyMedia>
          <EmptyTitle>Reservations</EmptyTitle>
          <EmptyDescription>
            Reservation management content can be added here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </DashboardLayout>
  );
}

export default ReservationsPage;
