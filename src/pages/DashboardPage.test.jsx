import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import DashboardPage from "./DashboardPage";
import { fetchGuests } from "../services/guests";

vi.mock("../services/guests", () => ({
  fetchGuests: vi.fn(),
  createGuest: vi.fn(),
  deleteGuest: vi.fn(),
  updateGuestStatus: vi.fn(),
}));

const guests = [
  { _id: "1", guestName: "Alice", guestLocation: "Phnom Penh", amount: 50, currency: "USD", status: "open" },
  { _id: "2", guestName: "Bob", guestLocation: "Siem Reap", amount: 20, currency: "USD", status: "completed" },
];

const renderPage = () =>
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );

describe("DashboardPage (contributions)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists contributions from the API", async () => {
    fetchGuests.mockResolvedValue(guests);
    renderPage();
    expect(await screen.findByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("shows empty state", async () => {
    fetchGuests.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText("No monetary contributions found.")).toBeInTheDocument();
  });

  it("shows an error when loading fails", async () => {
    fetchGuests.mockRejectedValue(new Error("Unable to load guests list."));
    renderPage();
    expect(await screen.findByText("Unable to load guests list.")).toBeInTheDocument();
  });

  it("filters by search term", async () => {
    fetchGuests.mockResolvedValue(guests);
    renderPage();
    await screen.findByText("Alice");
    await userEvent.type(screen.getByPlaceholderText("Search contributions"), "siem");
    expect(screen.queryByText("Alice")).not.toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("opens the add contribution dialog", async () => {
    fetchGuests.mockResolvedValue(guests);
    renderPage();
    await screen.findByText("Alice");
    await userEvent.click(screen.getByRole("button", { name: "Add Contribution" }));
    expect(screen.getByText("Add monetary contribution")).toBeInTheDocument();
  });
});
