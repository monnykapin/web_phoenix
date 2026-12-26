import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeftIcon,
  InfoIcon,
  ListChecksIcon,
  PanelsTopLeftIcon,
  UsersIcon,
} from "lucide-react";
import AppDialog from "@/components/AppDialog";
import FormError from "@/components/FormError";
import FormField from "@/components/FormField";
import ListState from "@/components/ListState";
import RowActions from "@/components/RowActions";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DialogFooter } from "@/components/ui/dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import DashboardLayout from "../components/DashboardLayout";
import { getAccessToken } from "../services/auth";
import {
  deleteProject,
  fetchProject,
  updateProject,
  updateProjectStatus,
} from "../services/projects";
import { toast } from "../lib/toast";

const STATUS_OPTIONS = [
  {
    value: "pending",
    label: "Pending",
    desc: "Awaiting kickoff or initial requirements",
  },
  {
    value: "in_progress",
    label: "In Progress",
    desc: "Active development and execution",
  },
  {
    value: "on_hold",
    label: "On Hold",
    desc: "Temporarily blocked or awaiting decisions",
  },
  {
    value: "completed",
    label: "Complete",
    desc: "All objectives and deliverables finished",
  },
];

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

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeStatus(status) {
  if (!status) return "pending";
  const s = String(status)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (s === "complete") return "completed";
  return s;
}

function formatStatus(status) {
  if (!status) return "-";
  const s = String(status)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (s === "pending") return "Pending";
  if (s === "in_progress") return "In Progress";
  if (s === "on_hold") return "On Hold";
  if (s === "completed" || s === "complete") return "Complete";
  if (s === "active") return "Active";
  if (s === "ongoing") return "Ongoing";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function Panel({ icon: Icon, title, children }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-4 text-primary" aria-hidden="true" />
          <h3>{title}</h3>
        </CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Edit Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    scopeText: "",
  });
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState("");

  // Delete Modal State
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Status Modal State
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("pending");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");

  useEffect(() => {
    let active = true;

    const loadProject = async () => {
      if (!id) return;
      setLoading(true);
      setError("");

      try {
        const accessToken = getAccessToken();
        const projectData = await fetchProject(accessToken, id);

        if (active) {
          setProject(projectData);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load project details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProject();

    return () => {
      active = false;
    };
  }, [id]);

  // Open Edit Modal
  const openEditModal = () => {
    if (!project) return;
    const scopeText = Array.isArray(project.scope)
      ? project.scope.join("\n")
      : "";
    setEditForm({
      name: project.name || "",
      description: project.description || "",
      scopeText,
    });
    setEditError("");
    setShowEditModal(true);
  };

  // Submit Update Project
  const handleUpdateProject = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) {
      setEditError("Project name is required.");
      return;
    }
    setUpdating(true);
    setEditError("");
    try {
      const accessToken = getAccessToken();
      const scope = editForm.scopeText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => (line.startsWith("-") ? line : `- ${line}`));

      const payload = {
        name: editForm.name.trim(),
        description: editForm.description.trim(),
        scope,
      };

      const updated = await updateProject(
        accessToken,
        project._id || id,
        payload,
      );
      setProject((prev) => ({
        ...prev,
        ...payload,
        ...(updated && typeof updated === "object" ? updated : {}),
        updatedAt: new Date().toISOString(),
      }));
      toast.success("Project updated successfully.");
      setShowEditModal(false);
    } catch (err) {
      setEditError(err.message || "Failed to update project.");
    } finally {
      setUpdating(false);
    }
  };

  // Open Delete Modal
  const openDeleteModal = () => {
    setDeleteInput("");
    setDeleteError("");
    setShowDeleteModal(true);
  };

  // Submit Delete Project
  const handleDeleteProject = async () => {
    if (deleteInput.trim().toLowerCase() !== "delete") return;
    setDeleting(true);
    setDeleteError("");
    try {
      const accessToken = getAccessToken();
      await deleteProject(accessToken, project._id || id);
      toast.success("Project deleted successfully.");
      setShowDeleteModal(false);
      navigate("/dashboard/projects");
    } catch (err) {
      setDeleteError(err.message || "Failed to delete project.");
      setDeleting(false);
    }
  };

  // Open Status Modal
  const openStatusModal = () => {
    if (!project) return;
    setSelectedStatus(normalizeStatus(project.status) || "pending");
    setStatusError("");
    setShowStatusModal(true);
  };

  // Submit Update Project Status
  const handleUpdateStatus = async () => {
    if (!selectedStatus) return;
    setUpdatingStatus(true);
    setStatusError("");
    try {
      const accessToken = getAccessToken();
      const updated = await updateProjectStatus(
        accessToken,
        project._id || id,
        selectedStatus,
      );
      setProject((prev) => ({
        ...prev,
        status: selectedStatus,
        ...(updated && typeof updated === "object" ? updated : {}),
        updatedAt: new Date().toISOString(),
      }));
      toast.success(
        `Project status updated to ${formatStatus(selectedStatus)}.`,
      );
      setShowStatusModal(false);
    } catch (err) {
      setStatusError(err.message || "Failed to update project status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const loaded = !loading && !error && project;
  const tasks = Array.isArray(project?.tasks) ? project.tasks : [];
  const members = Array.isArray(project?.member) ? project.member : [];
  const emptyCopy = "text-sm text-muted-foreground";

  return (
    <DashboardLayout
      title="Project Details"
      kicker="Projects"
      footerNote="Project details panel"
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/dashboard/projects">
              <ArrowLeftIcon data-icon="inline-start" />
              Back to Projects
            </Link>
          </Button>
          {loaded ? (
            <RowActions label="Project actions">
              <DropdownMenuItem onSelect={openEditModal}>
                Update Project
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={openStatusModal}>
                Change Project Status
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={openDeleteModal}
              >
                Delete Project
              </DropdownMenuItem>
            </RowActions>
          ) : null}
        </>
      }
    >
      <ListState
        loading={loading}
        loadingLabel="Loading project details..."
        error={error}
      />

      {error ? (
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => navigate("/dashboard/projects")}
        >
          Return to Project List
        </Button>
      ) : null}

      {loaded ? (
        <>
          <Card>
            <CardContent className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold break-words">
                  {project.name || "Untitled Project"}
                </h2>
                <p className="mt-1 text-muted-foreground">
                  {project.description ||
                    "No description provided for this project."}
                </p>
              </div>
              <StatusBadge status={project.status}>
                {formatStatus(project.status)}
              </StatusBadge>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              ["Status", formatStatus(project.status)],
              ["Created Date", formatDate(project.createdAt)],
              ["Last Updated", formatDate(project.updatedAt)],
              ["Tasks", tasks.length],
              ["Members", members.length],
            ].map(([label, value]) => (
              <Card size="sm" key={label}>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-1 font-semibold">{value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Panel icon={ListChecksIcon} title="Project Scope">
              {Array.isArray(project.scope) && project.scope.length > 0 ? (
                <ul className="list-disc space-y-1.5 pl-5 marker:text-primary">
                  {project.scope.map((item, index) => (
                    <li key={index}>{item.replace(/^-\s*/, "")}</li>
                  ))}
                </ul>
              ) : (
                <p className={emptyCopy}>No scope items defined.</p>
              )}
            </Panel>

            <Panel icon={PanelsTopLeftIcon} title={`Tasks (${tasks.length})`}>
              {tasks.length > 0 ? (
                <ul className="divide-y">
                  {tasks.map((task, idx) => (
                    <li key={idx} className="py-2 break-words">
                      {typeof task === "object"
                        ? task.name || task.title || JSON.stringify(task)
                        : String(task)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={emptyCopy}>
                  No tasks recorded for this project yet.
                </p>
              )}
            </Panel>

            <Panel icon={UsersIcon} title={`Team Members (${members.length})`}>
              {members.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {members.map((mem, idx) => (
                    <Badge key={idx} variant="secondary">
                      {typeof mem === "object"
                        ? mem.name || mem.email || mem._id
                        : String(mem)}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className={emptyCopy}>No team members assigned.</p>
              )}
            </Panel>

            <Panel icon={InfoIcon} title="System Information">
              <dl className="divide-y">
                {[
                  ["Project ID", project._id || project.id || "-"],
                  [
                    "Created By",
                    typeof project.createdBy === "object"
                      ? project.createdBy?.name ||
                        project.createdBy?._id ||
                        "-"
                      : project.createdBy || "-",
                  ],
                  ["Created At", formatDateTime(project.createdAt)],
                  ["Updated At", formatDateTime(project.updatedAt)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex flex-wrap justify-between gap-2 py-2"
                  >
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-mono text-xs break-all">{value}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          </div>
        </>
      ) : null}

      <AppDialog
        open={Boolean(showEditModal && project)}
        onClose={() => setShowEditModal(false)}
        busy={updating}
        title="Update Project"
        description="Update the project information and details below."
      >
        <form onSubmit={handleUpdateProject} className="flex flex-col gap-4">
          <FormField label="Project Name *">
            <Input
              type="text"
              required
              value={editForm.name}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="e.g. Phoenix Redesign"
            />
          </FormField>

          <FormField label="Description">
            <Textarea
              rows={3}
              value={editForm.description}
              onChange={(e) =>
                setEditForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Brief overview or goals of this project"
            />
          </FormField>

          <FormField label="Project Scope (one item per line)">
            <Textarea
              rows={4}
              value={editForm.scopeText}
              onChange={(e) =>
                setEditForm((prev) => ({
                  ...prev,
                  scopeText: e.target.value,
                }))
              }
              placeholder={"-testing new version\n-update new version"}
            />
          </FormField>

          <FormError>{editError}</FormError>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowEditModal(false)}
              disabled={updating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updating}>
              {updating ? "Saving..." : "Update Project"}
            </Button>
          </DialogFooter>
        </form>
      </AppDialog>

      <AppDialog
        open={Boolean(showStatusModal && project)}
        onClose={() => setShowStatusModal(false)}
        busy={updatingStatus}
        title="Change Project Status"
        description={
          <>
            Select a new status for <strong>{project?.name}</strong>.
          </>
        }
      >
        <div className="grid gap-2 sm:grid-cols-2">
          {STATUS_OPTIONS.map((opt) => {
            const isSelected = selectedStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={isSelected}
                className={cn(
                  "flex flex-col items-start gap-1.5 rounded-lg border p-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                  isSelected && "border-primary bg-accent hover:bg-accent",
                )}
                onClick={() => setSelectedStatus(opt.value)}
              >
                <StatusBadge status={opt.value}>{opt.label}</StatusBadge>
                <span className="text-xs text-muted-foreground">
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>

        <FormError>{statusError}</FormError>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowStatusModal(false)}
            disabled={updatingStatus}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleUpdateStatus}
            disabled={
              updatingStatus ||
              selectedStatus === normalizeStatus(project?.status)
            }
          >
            {updatingStatus ? "Updating..." : "Update Status"}
          </Button>
        </DialogFooter>
      </AppDialog>

      <AppDialog
        open={Boolean(showDeleteModal && project)}
        onClose={() => setShowDeleteModal(false)}
        busy={deleting}
        title="Delete Project"
        description={
          <>
            Are you sure you want to delete{" "}
            <strong>{project?.name || "this project"}</strong>? This action is
            permanent and cannot be undone.
          </>
        }
      >
        <label className="flex flex-col gap-1.5">
          <span>
            Please type <strong>delete</strong> to confirm:
          </span>
          <Input
            type="text"
            value={deleteInput}
            onChange={(e) => setDeleteInput(e.target.value)}
            placeholder='Type "delete" to proceed'
            autoFocus
          />
        </label>

        <FormError>{deleteError}</FormError>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowDeleteModal(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDeleteProject}
            disabled={
              deleteInput.trim().toLowerCase() !== "delete" || deleting
            }
          >
            {deleting ? "Deleting..." : "Delete Project"}
          </Button>
        </DialogFooter>
      </AppDialog>
    </DashboardLayout>
  );
}

export default ProjectDetailPage;
