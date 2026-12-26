import { useEffect, useMemo, useState } from "react";
import { ChevronDownIcon, PlusIcon } from "lucide-react";
import AppDialog from "@/components/AppDialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import FormError from "@/components/FormError";
import FormField from "@/components/FormField";
import ListState from "@/components/ListState";
import PaginationBar from "@/components/PaginationBar";
import RowActions from "@/components/RowActions";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DialogFooter } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "../lib/toast";
import DashboardLayout from "../components/DashboardLayout";
import { getAccessToken } from "../services/auth";
import {
  createRental,
  deleteRental,
  fetchRentalStatus,
  fetchRentals,
  recordRentalPayment,
  updateRental,
  updateRentalStatus,
} from "../services/rentals";
import { createRoom, fetchRooms } from "../services/rooms";

const STATUS_VALUES = ["all", "paid", "pending", "overdue"];

const MANUAL_STATUS_VALUES = [
  { value: "pending", label: "Pending" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
];

const STAT_ROWS = [
  [
    { key: "totalRentals", label: "Total Rentals", type: "count" },
    { key: "paid", label: "Paid", type: "count" },
    { key: "pending", label: "Pending", type: "count" },
    { key: "overdue", label: "Overdue", type: "count" },
  ],
  [
    { key: "allTimeCollect", label: "All Time Collect", type: "amount" },
    { key: "expectedRent", label: "Expected Collect", type: "amount" },
    { key: "collectedRent", label: "Collected Rent", type: "amount" },
    { key: "outstandingRent", label: "Outstanding Rent", type: "amount" },
  ],
];

function formatStatus(status) {
  if (!status) return "-";
  const labels = {
    paid: "Paid",
    pending: "Pending",
    unpaid: "Unpaid",
    overdue: "Overdue",
    active: "Active",
    vacant: "Vacant",
    occupied: "Occupied",
    "moved-out": "Moved Out",
    "move-out": "Moved Out",
  };
  if (labels[status]) return labels[status];
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatAmount(amount) {
  const numericAmount = Number(amount);
  if (Number.isNaN(numericAmount)) return amount || "-";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(numericAmount);
}

// roomId/tenantId can be a plain id string, null, or a populated object
// (e.g. { _id, number }) from the API. Return a safe string to display.
function formatReference(value) {
  if (!value) return "";
  if (typeof value === "object") {
    return (
      value.number || value.name || value.title || value.code || value._id || ""
    );
  }
  return value;
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function toDateInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 10);
}

// Extract the day-of-month (01-31) from a dueDate, safe against timezone
// shifts for "YYYY-MM-DD" strings (parsed as UTC).
function extractDayPart(value) {
  if (!value) return "";
  if (typeof value === "string") {
    const match = value.match(/^\d{4}-\d{2}-(\d{2})/);
    if (match) return match[1];
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return String(date.getDate()).padStart(2, "0");
}

function getCurrentMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

// Build the payment date "YYYY-MM-DD": year/month come from the active month
// filter (or the current month when no filter is set); the day comes from the
// rental's dueDate, falling back to today.
function getPaymentDate(monthFilter, rental) {
  const now = new Date();
  const year = monthFilter
    ? monthFilter.slice(0, 4)
    : String(now.getFullYear());
  const month = monthFilter
    ? monthFilter.slice(5, 7)
    : String(now.getMonth() + 1).padStart(2, "0");
  const day =
    extractDayPart(rental?.dueDate) || String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const EMPTY_FORM = {
  roomId: "",
  roomNumber: "",
  tenantId: "",
  moveInDate: "",
  moveOutDate: "",
  rentAmount: "35",
  dueDate: "",
};

function RentalsPage() {
  const pageSize = 10;
  const [rentals, setRentals] = useState([]);
  const [total, setTotal] = useState(0);
  const [loadingRentals, setLoadingRentals] = useState(true);
  const [rentalsError, setRentalsError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState(getCurrentMonth);
  const [page, setPage] = useState(1);

  const [confirmAction, setConfirmAction] = useState(null);
  const [busyId, setBusyId] = useState("");

  const [stats, setStats] = useState(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingRental, setCreatingRental] = useState(false);
  const [createRentalError, setCreateRentalError] = useState("");
  const [newRentalForm, setNewRentalForm] = useState(EMPTY_FORM);

  const [showEditModal, setShowEditModal] = useState(false);
  const [savingRental, setSavingRental] = useState(false);
  const [updateRentalError, setUpdateRentalError] = useState("");
  const [editRentalForm, setEditRentalForm] = useState(EMPTY_FORM);
  const [editRentalId, setEditRentalId] = useState("");

  const [rooms, setRooms] = useState([]);
  const [roomsError, setRoomsError] = useState("");

  const [showRoomModal, setShowRoomModal] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [createRoomError, setCreateRoomError] = useState("");
  const [newRoomForm, setNewRoomForm] = useState({
    number: "",
    description: "",
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    let active = true;

    const loadRentals = async () => {
      setLoadingRentals(true);
      setRentalsError("");

      try {
        const accessToken = getAccessToken();
        const data = await fetchRentals(accessToken, {
          offset: (page - 1) * pageSize,
          limit: pageSize,
          status: statusFilter === "all" ? "" : statusFilter,
          month: monthFilter,
        });

        if (active) {
          setRentals(data.rentals);
          setTotal(data.total);
          setStats(data.stats);
        }
      } catch (error) {
        if (active) {
          setRentalsError(error.message || "Unable to load rentals list.");
        }
      } finally {
        if (active) {
          setLoadingRentals(false);
        }
      }
    };

    loadRentals();

    return () => {
      active = false;
    };
  }, [page, statusFilter, monthFilter]);

  useEffect(() => {
    let active = true;

    const loadRooms = async () => {
      try {
        const accessToken = getAccessToken();
        const roomsData = await fetchRooms(accessToken);
        if (active) setRooms(roomsData);
      } catch (error) {
        if (active) {
          setRoomsError(error.message || "Unable to load rooms.");
        }
      }
    };

    loadRooms();

    return () => {
      active = false;
    };
  }, []);

  const filteredRentals = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return rentals.filter((rental) => {
      const searchableFields = [
        formatReference(rental.roomId),
        formatReference(rental.tenantId),
        rental.rentAmount,
        rental.paymentStatus,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return !query || searchableFields.includes(query);
    });
  }, [rentals, searchTerm]);

  const availableRooms = useMemo(
    () => rooms.filter((room) => room.status !== "rented"),
    [rooms],
  );

  const statRows = useMemo(() => {
    if (!stats || typeof stats !== "object" || Array.isArray(stats)) {
      return [];
    }

    return STAT_ROWS.map((row) =>
      row.filter((card) => card.key in stats),
    ).filter((row) => row.length > 0);
  }, [stats]);

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setMonthFilter(getCurrentMonth());
    setPage(1);
  };

  const openEditModal = (rental) => {
    setEditRentalId(rental._id || rental.id);
    setEditRentalForm({
      roomId:
        rental.roomId && typeof rental.roomId === "object"
          ? rental.roomId._id || ""
          : rental.roomId || "",
      roomNumber:
        rental.roomId && typeof rental.roomId === "object"
          ? rental.roomId.number || ""
          : "",
      tenantId:
        rental.tenantId && typeof rental.tenantId === "object"
          ? rental.tenantId._id || ""
          : rental.tenantId || "",
      moveInDate: toDateInputValue(rental.moveInDate),
      moveOutDate: toDateInputValue(rental.moveOutDate),
      rentAmount: rental.rentAmount ?? "",
      dueDate: toDateInputValue(rental.dueDate),
    });
    setUpdateRentalError("");
    setShowEditModal(true);
  };

  const handleCreateRental = async (event) => {
    event.preventDefault();
    setCreatingRental(true);
    setCreateRentalError("");

    try {
      const accessToken = getAccessToken();
      const createdRental = await createRental(accessToken, {
        roomId: newRentalForm.roomId || null,
        tenantId: newRentalForm.tenantId || null,
        moveInDate: newRentalForm.moveInDate || undefined,
        moveOutDate: newRentalForm.moveOutDate || undefined,
        rentAmount: Number(newRentalForm.rentAmount),
        dueDate: newRentalForm.dueDate || undefined,
      });

      if (
        statusFilter === "all" ||
        statusFilter === createdRental.paymentStatus
      ) {
        setRentals((currentRentals) =>
          [createdRental, ...currentRentals].slice(0, pageSize),
        );
        setTotal((currentTotal) => currentTotal + 1);
      }

      setShowCreateModal(false);
      setNewRentalForm(EMPTY_FORM);
      toast.success("Rental room added successfully.");
    } catch (error) {
      setCreateRentalError(error.message || "Unable to create rental.");
    } finally {
      setCreatingRental(false);
    }
  };

  const handleCreateRoom = async (event) => {
    event.preventDefault();
    setCreatingRoom(true);
    setCreateRoomError("");

    try {
      const accessToken = getAccessToken();
      const createdRoom = await createRoom(accessToken, {
        number: newRoomForm.number,
        description: newRoomForm.description || undefined,
      });

      setRooms((currentRooms) => [createdRoom, ...currentRooms]);
      // Pre-select the newly created room in the create-rental form.
      setNewRentalForm((currentForm) => ({
        ...currentForm,
        roomId: createdRoom._id || createdRoom.id || currentForm.roomId,
      }));
      setShowRoomModal(false);
      setNewRoomForm({ number: "", description: "" });
      toast.success("Room added successfully.");
    } catch (error) {
      setCreateRoomError(error.message || "Unable to create room.");
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleUpdateRental = async (event) => {
    event.preventDefault();
    setSavingRental(true);
    setUpdateRentalError("");

    try {
      const accessToken = getAccessToken();
      const updatedRental = await updateRental(accessToken, editRentalId, {
        roomId: editRentalForm.roomId || null,
        tenantId: editRentalForm.tenantId || null,
        moveInDate: editRentalForm.moveInDate || undefined,
        moveOutDate: editRentalForm.moveOutDate || null,
        rentAmount: Number(editRentalForm.rentAmount),
        dueDate: editRentalForm.dueDate || undefined,
      });

      setRentals((currentRentals) =>
        currentRentals.map((rental) =>
          (rental._id || rental.id) === editRentalId
            ? { ...rental, ...updatedRental }
            : rental,
        ),
      );

      setShowEditModal(false);
      toast.success("Rental room updated successfully.");
    } catch (error) {
      setUpdateRentalError(error.message || "Unable to update rental.");
    } finally {
      setSavingRental(false);
    }
  };

  const handleRecordPayment = async (rentalId) => {
    setBusyId(rentalId);
    setRentalsError("");

    try {
      const accessToken = getAccessToken();
      const updatedRental = await recordRentalPayment(accessToken, rentalId);

      setRentals((currentRentals) =>
        currentRentals.map((rental) =>
          (rental._id || rental.id) === rentalId
            ? { ...rental, ...updatedRental, paymentStatus: "paid" }
            : rental,
        ),
      );
      setConfirmAction(null);
      toast.success("Payment recorded successfully.");
    } catch (error) {
      setRentalsError(error.message || "Unable to record payment.");
    } finally {
      setBusyId("");
    }
  };

  const handleRefreshStatus = async (rentalId) => {
    setBusyId(rentalId);
    setRentalsError("");

    try {
      const accessToken = getAccessToken();
      const status = await fetchRentalStatus(accessToken, rentalId);
      const statusValue =
        typeof status === "string" ? status : status?.paymentStatus;

      if (statusValue) {
        setRentals((currentRentals) =>
          currentRentals.map((rental) =>
            (rental._id || rental.id) === rentalId
              ? { ...rental, paymentStatus: statusValue }
              : rental,
          ),
        );
      }
      toast.success("Rental status refreshed.");
    } catch (error) {
      setRentalsError(error.message || "Unable to refresh rental status.");
    } finally {
      setBusyId("");
    }
  };

  const handleUpdateStatus = async (rentalId, status) => {
    setBusyId(rentalId);
    setRentalsError("");

    try {
      const accessToken = getAccessToken();
      const rental = rentals.find((item) => (item._id || item.id) === rentalId);

      // Selecting "Paid" records an actual payment instead of just flipping
      // the status: POST /rentals/:id/payments with { amount, paymentDate }.
      // paymentDate's year/month come from the active month filter (or the
      // current month), and the day comes from the rental's dueDate (or today).
      if (status === "paid") {
        const amount = Number(rental?.rentAmount);
        const paymentData = {
          paymentDate: getPaymentDate(monthFilter, rental),
        };
        if (Number.isFinite(amount)) {
          paymentData.amount = amount;
        }

        const updatedRental = await recordRentalPayment(
          accessToken,
          rentalId,
          paymentData,
        );

        setRentals((currentRentals) =>
          currentRentals.map((item) =>
            (item._id || item.id) === rentalId
              ? { ...item, ...updatedRental, paymentStatus: "paid" }
              : item,
          ),
        );

        toast.success("Payment recorded successfully.");
        return;
      }

      const updatedRental = await updateRentalStatus(
        accessToken,
        rentalId,
        status,
      );
      const mergedRental =
        updatedRental && typeof updatedRental === "object"
          ? updatedRental
          : { status, paymentStatus: status };

      setRentals((currentRentals) =>
        currentRentals.map((item) =>
          (item._id || item.id) === rentalId
            ? { ...item, ...mergedRental, status, paymentStatus: status }
            : item,
        ),
      );

      toast.success("Rental status updated.");
    } catch (error) {
      setRentalsError(error.message || "Unable to update rental status.");
    } finally {
      setBusyId("");
    }
  };

  const handleDeleteRental = async (rentalId) => {
    setBusyId(rentalId);
    setRentalsError("");

    try {
      const accessToken = getAccessToken();
      await deleteRental(accessToken, rentalId);

      setRentals((currentRentals) =>
        currentRentals.filter(
          (rental) => (rental._id || rental.id) !== rentalId,
        ),
      );
      setTotal((currentTotal) => Math.max(0, currentTotal - 1));
      setConfirmAction(null);
      toast.success("Rental room deleted successfully.");

      if (rentals.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      }
    } catch (error) {
      setRentalsError(error.message || "Unable to delete rental.");
    } finally {
      setBusyId("");
    }
  };

  const confirmCopy =
    confirmAction?.actionType === "delete"
      ? `Are you sure you want to delete ${confirmAction.label}?`
      : `Record payment for ${confirmAction?.label}? The status will be set to paid.`;

  const emptyMessage =
    rentals.length === 0
      ? "No rental rooms found."
      : filteredRentals.length === 0
        ? "No rental rooms match your filters."
        : "";

  return (
    <DashboardLayout
      title="Rental Rooms"
      footerNote="Rental room management panel"
      actions={
        <>
          <RowActions label="More actions">
            <DropdownMenuItem onSelect={() => setShowRoomModal(true)}>
              Add Room
            </DropdownMenuItem>
          </RowActions>
          <Button type="button" onClick={() => setShowCreateModal(true)}>
            <PlusIcon data-icon="inline-start" />
            Add Rental Room
          </Button>
        </>
      }
    >
      {statRows.map((row, rowIndex) => (
        <div
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          key={`stats-row-${rowIndex}`}
        >
          {row.map((card) => (
            <Card size="sm" key={card.key}>
              <CardContent>
                <p className="text-sm text-muted-foreground">{card.label}</p>
                <p className="mt-1 text-2xl font-bold break-words tabular-nums">
                  {card.type === "amount"
                    ? formatAmount(stats[card.key])
                    : typeof stats[card.key] === "number"
                      ? stats[card.key].toLocaleString("en-US")
                      : String(stats[card.key])}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      ))}

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_11rem_11rem_auto]">
            <FormField label="Search">
              <Input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by room, tenant, amount or status"
              />
            </FormField>

            <FormField label="Status">
              <NativeSelect
                className="w-full"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                {STATUS_VALUES.map((status) => (
                  <NativeSelectOption key={status} value={status}>
                    {status === "all" ? "All statuses" : formatStatus(status)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>

            <FormField label="Month">
              <Input
                type="month"
                value={monthFilter}
                onChange={(event) => {
                  setMonthFilter(event.target.value);
                  setPage(1);
                }}
              />
            </FormField>

            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear Filter
            </Button>
          </div>

          <ListState
            loading={loadingRentals}
            loadingLabel="Loading rental rooms..."
            error={rentalsError}
            emptyMessage={emptyMessage}
          />

          {!loadingRentals && !rentalsError && filteredRentals.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Room</TableHead>
                    <TableHead>Move In</TableHead>
                    <TableHead>Move Out</TableHead>
                    <TableHead>Rent</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Payment Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRentals.map((rental, index) => {
                    const key = rental._id || rental.id || index;
                    const isBusy = busyId === key;
                    const displayName =
                      formatReference(rental.roomId) ||
                      formatReference(rental.tenantId) ||
                      `Rental ${index + 1}`;

                    return (
                      <TableRow key={key}>
                        <TableCell className="font-medium">
                          {formatReference(rental.roomId) || "-"}
                        </TableCell>
                        <TableCell>{formatDate(rental.moveInDate)}</TableCell>
                        <TableCell>{formatDate(rental.moveOutDate)}</TableCell>
                        <TableCell className="tabular-nums">
                          {formatAmount(rental.rentAmount)}
                        </TableCell>
                        <TableCell>{formatDate(rental.dueDate)}</TableCell>
                        <TableCell>{formatDate(rental.paymentDate)}</TableCell>
                        <TableCell>
                          <DropdownMenu modal={false}>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className="flex items-center gap-1 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                                aria-label="Change rental status"
                                disabled={isBusy}
                              >
                                <StatusBadge status={rental.paymentStatus}>
                                  {formatStatus(rental.paymentStatus)}
                                  <ChevronDownIcon />
                                </StatusBadge>
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="start"
                              className="w-auto min-w-36"
                            >
                              {MANUAL_STATUS_VALUES.map((option) => (
                                <DropdownMenuItem
                                  key={option.value}
                                  disabled={isBusy}
                                  onSelect={() =>
                                    handleUpdateStatus(key, option.value)
                                  }
                                >
                                  {option.label}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                        <TableCell className="text-right">
                          <RowActions
                            label="Open rental actions"
                            disabled={isBusy}
                          >
                            <DropdownMenuItem
                              onSelect={() =>
                                setConfirmAction({
                                  actionType: "payment",
                                  rentalId: key,
                                  label: displayName,
                                })
                              }
                            >
                              Record Payment
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => handleRefreshStatus(key)}
                            >
                              Refresh Status
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => openEditModal(rental)}
                            >
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() =>
                                setConfirmAction({
                                  actionType: "delete",
                                  rentalId: key,
                                  label: displayName,
                                })
                              }
                            >
                              Delete
                            </DropdownMenuItem>
                          </RowActions>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <PaginationBar
                summary={`Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total} rental rooms`}
                previousDisabled={page <= 1}
                nextDisabled={page >= totalPages}
                onPrevious={() => setPage((currentPage) => currentPage - 1)}
                onNext={() => setPage((currentPage) => currentPage + 1)}
              />
            </>
          ) : null}
        </CardContent>
      </Card>

      {confirmAction ? (
        <ConfirmDialog
          title={
            confirmAction.actionType === "delete"
              ? "Delete rental room"
              : "Record payment"
          }
          description={confirmCopy}
          confirmLabel={
            busyId === confirmAction.rentalId
              ? confirmAction.actionType === "delete"
                ? "Deleting..."
                : "Recording..."
              : "Confirm"
          }
          destructive={confirmAction.actionType === "delete"}
          busy={busyId === confirmAction.rentalId}
          onClose={() => setConfirmAction(null)}
          onConfirm={() => {
            if (confirmAction.actionType === "delete") {
              handleDeleteRental(confirmAction.rentalId);
              return;
            }
            handleRecordPayment(confirmAction.rentalId);
          }}
        />
      ) : null}

      <AppDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        busy={creatingRental}
        title="Add rental room"
      >
        <form className="flex flex-col gap-4" onSubmit={handleCreateRental}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Room">
              <NativeSelect
                className="w-full"
                value={newRentalForm.roomId}
                onChange={(event) =>
                  setNewRentalForm((currentForm) => ({
                    ...currentForm,
                    roomId: event.target.value,
                  }))
                }
              >
                <NativeSelectOption value="">
                  Select a room
                </NativeSelectOption>
                {availableRooms.map((room) => {
                  const roomKey = room._id || room.id;
                  return (
                    <NativeSelectOption key={roomKey} value={roomKey}>
                      {room.number || room.name || roomKey}
                    </NativeSelectOption>
                  );
                })}
              </NativeSelect>
              {roomsError ? (
                <span className="text-sm text-destructive">{roomsError}</span>
              ) : null}
              {!roomsError &&
              rooms.length > 0 &&
              availableRooms.length === 0 ? (
                <span className="text-sm text-muted-foreground">
                  No available rooms — every room is currently rented.
                </span>
              ) : null}
              {!roomsError && rooms.length === 0 ? (
                <span className="text-sm text-muted-foreground">
                  No rooms yet — add one via the ⋮ menu.
                </span>
              ) : null}
            </FormField>
            <FormField label="Tenant ID">
              <Input
                type="text"
                value={newRentalForm.tenantId}
                onChange={(event) =>
                  setNewRentalForm((currentForm) => ({
                    ...currentForm,
                    tenantId: event.target.value,
                  }))
                }
                placeholder="Optional"
              />
            </FormField>
            <FormField label="Move-in date">
              <Input
                type="date"
                value={newRentalForm.moveInDate}
                onChange={(event) =>
                  setNewRentalForm((currentForm) => ({
                    ...currentForm,
                    moveInDate: event.target.value,
                  }))
                }
                required
              />
            </FormField>
            <FormField label="Rent (USD)">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={newRentalForm.rentAmount}
                onChange={(event) =>
                  setNewRentalForm((currentForm) => ({
                    ...currentForm,
                    rentAmount: event.target.value,
                  }))
                }
                placeholder="0.00"
                required
              />
            </FormField>
            <FormField label="Due date" className="sm:col-span-2">
              <Input
                type="date"
                value={newRentalForm.dueDate}
                onChange={(event) =>
                  setNewRentalForm((currentForm) => ({
                    ...currentForm,
                    dueDate: event.target.value,
                  }))
                }
                required
              />
            </FormField>
          </div>

          <FormError>{createRentalError}</FormError>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCreateModal(false)}
              disabled={creatingRental}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creatingRental}>
              {creatingRental ? "Saving..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </AppDialog>

      <AppDialog
        open={showRoomModal}
        onClose={() => setShowRoomModal(false)}
        busy={creatingRoom}
        title="Add room"
      >
        <form className="flex flex-col gap-4" onSubmit={handleCreateRoom}>
          <FormField label="Number">
            <Input
              type="text"
              inputMode="numeric"
              value={newRoomForm.number}
              onChange={(event) =>
                setNewRoomForm((currentForm) => ({
                  ...currentForm,
                  number: event.target.value.replace(/\D/g, ""),
                }))
              }
              placeholder="e.g. 2"
              required
            />
          </FormField>

          <FormField label="Description">
            <Input
              type="text"
              value={newRoomForm.description}
              onChange={(event) =>
                setNewRoomForm((currentForm) => ({
                  ...currentForm,
                  description: event.target.value,
                }))
              }
              placeholder="e.g. Floor 1 room"
            />
          </FormField>

          <FormError>{createRoomError}</FormError>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowRoomModal(false)}
              disabled={creatingRoom}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creatingRoom}>
              {creatingRoom ? "Saving..." : "Add Room"}
            </Button>
          </DialogFooter>
        </form>
      </AppDialog>

      <AppDialog
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        busy={savingRental}
        title="Edit rental room"
        className="sm:max-w-2xl"
      >
        <form className="flex flex-col gap-4" onSubmit={handleUpdateRental}>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Room ID">
              <Input
                type="text"
                value={editRentalForm.roomId}
                onChange={(event) =>
                  setEditRentalForm((currentForm) => ({
                    ...currentForm,
                    roomId: event.target.value,
                  }))
                }
                placeholder="e.g. Room A101"
              />
            </FormField>
            <FormField label="Room Number">
              <Input
                type="text"
                value={editRentalForm.roomNumber}
                readOnly
                placeholder="—"
                className="bg-muted"
              />
            </FormField>
            <FormField label="Tenant ID">
              <Input
                type="text"
                value={editRentalForm.tenantId}
                onChange={(event) =>
                  setEditRentalForm((currentForm) => ({
                    ...currentForm,
                    tenantId: event.target.value,
                  }))
                }
                placeholder="Optional"
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Move-in date">
              <Input
                type="date"
                value={editRentalForm.moveInDate}
                onChange={(event) =>
                  setEditRentalForm((currentForm) => ({
                    ...currentForm,
                    moveInDate: event.target.value,
                  }))
                }
                required
              />
            </FormField>
            <FormField label="Rent (USD)">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={editRentalForm.rentAmount}
                onChange={(event) =>
                  setEditRentalForm((currentForm) => ({
                    ...currentForm,
                    rentAmount: event.target.value,
                  }))
                }
                placeholder="0.00"
                required
              />
            </FormField>
            <FormField label="Move-out date">
              <Input
                type="date"
                value={editRentalForm.moveOutDate}
                onChange={(event) =>
                  setEditRentalForm((currentForm) => ({
                    ...currentForm,
                    moveOutDate: event.target.value,
                  }))
                }
              />
            </FormField>
            <FormField label="Due date">
              <Input
                type="date"
                value={editRentalForm.dueDate}
                onChange={(event) =>
                  setEditRentalForm((currentForm) => ({
                    ...currentForm,
                    dueDate: event.target.value,
                  }))
                }
                required
              />
            </FormField>
          </div>

          <FormError>{updateRentalError}</FormError>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowEditModal(false)}
              disabled={savingRental}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingRental}>
              {savingRental ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </AppDialog>
    </DashboardLayout>
  );
}

export default RentalsPage;
