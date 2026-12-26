import { CheckIcon } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import heroImg from "../assets/hero.png";

const previewStats = [
  { value: "128", label: "Rooms" },
  { value: "92%", label: "Collected" },
  { value: "7", label: "Overdue" },
];

const previewRows = [
  { room: "Room 101", meta: "Due 05 Aug", status: "paid", label: "Paid" },
  { room: "Room 204", meta: "Due 05 Aug", status: "pending", label: "Pending" },
  { room: "Room 312", meta: "Due 01 Aug", status: "overdue", label: "Overdue" },
];

const features = [
  "Rental room tracking",
  "Monetary contributions",
  "Monthly reports",
];

function HeroPanel() {
  return (
    <section
      className="flex flex-col justify-center gap-8 bg-linear-to-br from-[#0f766e] to-[#0c4a6e] p-6 text-white md:p-12"
      aria-label="Phoenix Dashboard preview"
    >
      <div className="flex items-center gap-3">
        <span
          className="flex size-11 items-center justify-center rounded-xl bg-white p-1.5"
          aria-hidden="true"
        >
          <img src={heroImg} alt="" className="size-full object-contain" />
        </span>
        <span className="flex flex-col leading-tight">
          <strong className="text-lg">Phoenix</strong>
          <small className="text-white/70">Dashboard</small>
        </span>
      </div>

      <div className="max-w-xl">
        <p className="text-xs font-medium tracking-widest text-teal-200 uppercase">
          Welcome back
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
          Sign in to your workspace
        </h1>
        <p className="mt-3 text-white/80">
          Keep rental rooms, contributions, and payments in one place — built for
          daily operations.
        </p>
      </div>

      <div
        className="hidden max-w-xl overflow-hidden rounded-xl bg-card text-card-foreground shadow-2xl lg:block"
        aria-hidden="true"
      >
        <div className="flex items-center gap-1.5 border-b px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-muted-foreground/30" />
          <span className="size-2.5 rounded-full bg-muted-foreground/30" />
          <span className="size-2.5 rounded-full bg-muted-foreground/30" />
          <span className="ml-3 font-mono text-xs text-muted-foreground">
            phoenix / rentals
          </span>
        </div>
        <div className="flex flex-col gap-3 p-4">
          <div className="grid grid-cols-3 gap-3">
            {previewStats.map((stat) => (
              <div className="rounded-lg border p-3" key={stat.label}>
                <p className="text-xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
          <ul className="divide-y">
            {previewRows.map((row) => (
              <li className="flex items-center gap-3 py-2.5" key={row.room}>
                <span className="font-medium">{row.room}</span>
                <span className="mr-auto text-xs text-muted-foreground">
                  {row.meta}
                </span>
                <StatusBadge status={row.status}>{row.label}</StatusBadge>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ul className="hidden flex-wrap gap-2 md:flex">
        {features.map((feature) => (
          <li
            key={feature}
            className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm"
          >
            <CheckIcon className="size-3.5" aria-hidden="true" />
            {feature}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default HeroPanel;
