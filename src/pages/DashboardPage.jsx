import { useEffect, useMemo, useState } from "react";
import { PlusIcon } from "lucide-react";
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
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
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
  createGuest,
  deleteGuest,
  fetchGuests,
  updateGuestStatus,
} from "../services/guests";

function DashboardPage() {
  const pageSize = 25;
  const [guests, setGuests] = useState([]);
  const [loadingGuests, setLoadingGuests] = useState(true);
  const [guestsError, setGuestsError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingGuestId, setUpdatingGuestId] = useState("");
  const [deletingGuestId, setDeletingGuestId] = useState("");
  const [confirmAction, setConfirmAction] = useState(null);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingGuest, setCreatingGuest] = useState(false);
  const [createGuestError, setCreateGuestError] = useState("");
  const [newGuestForm, setNewGuestForm] = useState({
    guestName: "",
    guestLocation: "",
    amount: "",
    currency: "USD",
    status: "outgoing",
  });

  useEffect(() => {
    let active = true;

    const loadGuests = async () => {
      setLoadingGuests(true);
      setGuestsError("");

      try {
        const accessToken = getAccessToken();
        const guestsData = await fetchGuests(accessToken, {
          offset: (page - 1) * pageSize,
          limit: pageSize,
        });

        if (active) {
          setGuests(guestsData);
          setHasNextPage(guestsData.length === pageSize);
        }
      } catch (error) {
        if (active) {
          setGuestsError(error.message || "Unable to load guests list.");
        }
      } finally {
        if (active) {
          setLoadingGuests(false);
        }
      }
    };

    loadGuests();

    return () => {
      active = false;
    };
  }, [page]);

  const statusOptions = useMemo(() => {
    const statuses = new Set(
      guests.map((guest) => guest.status).filter(Boolean),
    );

    return ["all", ...statuses];
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return guests.filter((guest) => {
      const searchableFields = [
        guest.guestName,
        guest.guestLocation,
        guest.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !query || searchableFields.includes(query);
      const matchesStatus =
        statusFilter === "all" || guest.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [guests, searchTerm, statusFilter]);

  const handleUpdateStatus = async (guestId, status) => {
    setUpdatingGuestId(guestId);
    setGuestsError("");

    try {
      const accessToken = getAccessToken();
      const updatedGuest = await updateGuestStatus(
        accessToken,
        guestId,
        status,
      );

      setGuests((currentGuests) =>
        currentGuests.map((guest) =>
          (guest._id || guest.id) === guestId
            ? { ...guest, ...updatedGuest, status }
            : guest,
        ),
      );
      setConfirmAction(null);
      toast.success("Monetary contribution updated successfully.");
    } catch (error) {
      setGuestsError(error.message || "Unable to update guest status.");
    } finally {
      setUpdatingGuestId("");
    }
  };

  const handleDeleteGuest = async (guestId) => {
    setDeletingGuestId(guestId);
    setGuestsError("");

    try {
      const accessToken = getAccessToken();
      await deleteGuest(accessToken, guestId);

      setGuests((currentGuests) =>
        currentGuests.filter((guest) => (guest._id || guest.id) !== guestId),
      );
      setConfirmAction(null);
      toast.success("Monetary contribution deleted successfully.");

      if (guests.length === 1 && page > 1) {
        setPage((currentPage) => currentPage - 1);
      }
    } catch (error) {
      setGuestsError(
        error.message || "Unable to delete monetary contribution.",
      );
    } finally {
      setDeletingGuestId("");
    }
  };

  const handleCreateGuest = async (event) => {
    event.preventDefault();
    setCreatingGuest(true);
    setCreateGuestError("");

    try {
      const accessToken = getAccessToken();
      const createdGuest = await createGuest(accessToken, newGuestForm);

      if (page === 1) {
        setGuests((currentGuests) =>
          [createdGuest, ...currentGuests].slice(0, pageSize),
        );
        setHasNextPage(true);
      } else {
        setPage(1);
      }

      setShowCreateModal(false);
      setNewGuestForm({
        guestName: "",
        guestLocation: "",
        amount: "",
        currency: "USD",
        status: "outgoing",
      });
      toast.success("Monetary contribution added successfully.");
    } catch (error) {
      setCreateGuestError(
        error.message || "Unable to create monetary contribution.",
      );
    } finally {
      setCreatingGuest(false);
    }
  };

  const formatStatus = (status) => {
    if (!status) return "-";
    if (status === "incoming") return "Open Incoming";
    if (status === "outgoing") return "Open Outgoing";
    if (status === "settled") return "Settled";
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const formatAmount = (amount, currency = "USD") => {
    const numericAmount = Number(amount);

    if (Number.isNaN(numericAmount)) {
      return amount || "-";
    }

    if (currency === "KHR") {
      return `៛${numericAmount.toLocaleString("en-US")}`;
    }

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(numericAmount);
  };

  const emptyMessage =
    guests.length === 0
      ? "No monetary contributions found."
      : filteredGuests.length === 0
        ? "No monetary contributions match your search."
        : "";

  const isConfirmBusy =
    Boolean(confirmAction) &&
    (updatingGuestId === confirmAction.guestId ||
      deletingGuestId === confirmAction.guestId);

  return (
    <DashboardLayout
      title="Monetary Contribution"
      description="Search monetary contributions by name, location, or status."
      footerNote="Guest operations panel"
      actions={
        <Button type="button" onClick={() => setShowCreateModal(true)}>
          <PlusIcon data-icon="inline-start" />
          Add Contribution
        </Button>
      }
    >
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <FormField label="Search">
              <Input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search contributions"
              />
            </FormField>

            <FormField label="Status">
              <NativeSelect
                className="w-full"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                {statusOptions.map((status) => (
                  <NativeSelectOption key={status} value={status}>
                    {status === "all" ? "All statuses" : formatStatus(status)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </FormField>
          </div>

          <ListState
            loading={loadingGuests}
            loadingLabel="Loading guests..."
            error={guestsError}
            emptyMessage={emptyMessage}
          />

          {!loadingGuests && !guestsError && filteredGuests.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredGuests.map((guest, index) => {
                    const key = guest._id || guest.id || index;
                    const nextStatus =
                      guest.status === "settled"
                        ? "outgoing"
                        : guest.status === "incoming"
                          ? "outgoing"
                          : "settled";
                    const menuLabel =
                      guest.status === "settled"
                        ? "Mark as outgoing"
                        : "Mark as settled";
                    const isBusy =
                      updatingGuestId === key || deletingGuestId === key;

                    return (
                      <TableRow key={key}>
                        <TableCell
                          className={
                            guest.status === "settled"
                              ? "font-medium text-muted-foreground line-through"
                              : "font-medium"
                          }
                        >
                          {guest.guestName || "Unnamed Guest"}
                        </TableCell>
                        <TableCell>{guest.guestLocation || "-"}</TableCell>
                        <TableCell className="tabular-nums">
                          {formatAmount(guest.amount, guest.currency)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={guest.status}>
                            {formatStatus(guest.status)}
                          </StatusBadge>
                        </TableCell>
                        <TableCell>
                          {guest.createdAt
                            ? new Date(guest.createdAt).toLocaleString()
                            : "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          <RowActions
                            label="Open guest actions"
                            disabled={isBusy}
                          >
                            <DropdownMenuItem
                              onSelect={() =>
                                setConfirmAction({
                                  actionType: "status",
                                  guestId: key,
                                  guestName: guest.guestName || "this guest",
                                  nextStatus,
                                  menuLabel,
                                })
                              }
                            >
                              {menuLabel}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() =>
                                setConfirmAction({
                                  actionType: "delete",
                                  guestId: key,
                                  guestName:
                                    guest.guestName || "this contribution",
                                  menuLabel: "Delete",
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
                summary={`Page ${page}`}
                previousDisabled={page === 1 || loadingGuests}
                nextDisabled={!hasNextPage || loadingGuests}
                onPrevious={() => setPage((currentPage) => currentPage - 1)}
                onNext={() => setPage((currentPage) => currentPage + 1)}
              />
            </>
          ) : null}
        </CardContent>
      </Card>

      {confirmAction ? (
        <ConfirmDialog
          title={confirmAction.menuLabel}
          description={
            confirmAction.actionType === "delete" ? (
              <>Are you sure you want to delete {confirmAction.guestName}?</>
            ) : (
              <>
                Are you sure you want to set {confirmAction.guestName} to{" "}
                <strong>{confirmAction.nextStatus}</strong>?
              </>
            )
          }
          confirmLabel={
            updatingGuestId === confirmAction.guestId
              ? "Updating..."
              : deletingGuestId === confirmAction.guestId
                ? "Deleting..."
                : confirmAction.menuLabel
          }
          destructive={confirmAction.actionType === "delete"}
          busy={isConfirmBusy}
          onClose={() => setConfirmAction(null)}
          onConfirm={() => {
            if (confirmAction.actionType === "delete") {
              handleDeleteGuest(confirmAction.guestId);
              return;
            }

            handleUpdateStatus(confirmAction.guestId, confirmAction.nextStatus);
          }}
        />
      ) : null}
      <AppDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        busy={creatingGuest}
        title="Add monetary contribution"
      >
        <form className="flex flex-col gap-4" onSubmit={handleCreateGuest}>
          <FormField label="Name">
            <Input
              type="text"
              value={newGuestForm.guestName}
              onChange={(event) =>
                setNewGuestForm((currentForm) => ({
                  ...currentForm,
                  guestName: event.target.value,
                }))
              }
              placeholder="Name of contributor"
              required
            />
          </FormField>

          <FormField label="Location">
            <Input
              type="text"
              value={newGuestForm.guestLocation}
              onChange={(event) =>
                setNewGuestForm((currentForm) => ({
                  ...currentForm,
                  guestLocation: event.target.value,
                }))
              }
              placeholder="Location of contributor"
              required
            />
          </FormField>

          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-4">
            <FormField label="Amount">
              <Input
                type="number"
                min="0"
                step="0.01"
                value={newGuestForm.amount}
                onChange={(event) =>
                  setNewGuestForm((currentForm) => ({
                    ...currentForm,
                    amount: event.target.value,
                  }))
                }
                placeholder="0.00"
                required
              />
            </FormField>

            <FormField label="Currency">
              <NativeSelect
                className="w-full"
                value={newGuestForm.currency}
                onChange={(event) =>
                  setNewGuestForm((currentForm) => ({
                    ...currentForm,
                    currency: event.target.value,
                  }))
                }
              >
                <NativeSelectOption value="USD">USD</NativeSelectOption>
                <NativeSelectOption value="KHR">KHR</NativeSelectOption>
              </NativeSelect>
            </FormField>
          </div>

          <FormField label="Status">
            <NativeSelect
              className="w-full"
              value={newGuestForm.status}
              onChange={(event) =>
                setNewGuestForm((currentForm) => ({
                  ...currentForm,
                  status: event.target.value,
                }))
              }
            >
              <NativeSelectOption value="outgoing">
                Open Outgoing
              </NativeSelectOption>
              <NativeSelectOption value="incoming">
                Open Incoming
              </NativeSelectOption>
              <NativeSelectOption value="settled">Settled</NativeSelectOption>
            </NativeSelect>
          </FormField>

          <FormError>{createGuestError}</FormError>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCreateModal(false)}
              disabled={creatingGuest}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creatingGuest}>
              {creatingGuest ? "Saving..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </AppDialog>
    </DashboardLayout>
  );
}

export default DashboardPage;
