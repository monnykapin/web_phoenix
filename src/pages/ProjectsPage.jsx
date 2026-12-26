import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PlusIcon } from "lucide-react";
import AppDialog from "@/components/AppDialog";
import FormError from "@/components/FormError";
import FormField from "@/components/FormField";
import ListState from "@/components/ListState";
import PaginationBar from "@/components/PaginationBar";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DialogFooter } from "@/components/ui/dialog";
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
import { Textarea } from "@/components/ui/textarea";
import DashboardLayout from "../components/DashboardLayout";
import { toast } from "../lib/toast";
import { getAccessToken } from "../services/auth";
import { createProject, fetchProjects } from "../services/projects";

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

function formatStatus(status) {
  if (!status) return "-";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function ProjectsPage() {
  const navigate = useNavigate();
  const pageSize = 25;
  const [projects, setProjects] = useState([]);
  const [total, setTotal] = useState(0);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectsError, setProjectsError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  // Create Project Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [createProjectError, setCreateProjectError] = useState("");
  const [newProjectForm, setNewProjectForm] = useState({
    name: "",
    description: "",
    scopeText: "",
    memberUser: "",
    memberRole: "developer",
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    let active = true;

    const loadProjects = async () => {
      setLoadingProjects(true);
      setProjectsError("");

      try {
        const accessToken = getAccessToken();
        const data = await fetchProjects(accessToken, {
          offset: (page - 1) * pageSize,
          limit: pageSize,
          status: statusFilter === "all" ? "" : statusFilter,
        });

        if (active) {
          setProjects(data.projects);
          setTotal(data.total);
        }
      } catch (error) {
        if (active) {
          setProjectsError(error.message || "Unable to load projects list.");
        }
      } finally {
        if (active) {
          setLoadingProjects(false);
        }
      }
    };

    loadProjects();

    return () => {
      active = false;
    };
  }, [page, statusFilter, reloadKey]);

  const filteredProjects = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return projects.filter((project) => {
      const searchableFields = [
        project._id,
        project.id,
        project.name,
        project.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return !query || searchableFields.includes(query);
    });
  }, [projects, searchTerm]);

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setPage(1);
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectForm.name.trim()) return;

    setCreatingProject(true);
    setCreateProjectError("");

    try {
      const accessToken = getAccessToken();

      // Format scope items with leading dash if omitted
      const scope = newProjectForm.scopeText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => (line.startsWith("-") ? line : `- ${line}`));

      // Format member array if provided
      const member = newProjectForm.memberUser.trim()
        ? [
            {
              user: newProjectForm.memberUser.trim(),
              role: newProjectForm.memberRole || "developer",
            },
          ]
        : [];

      const payload = {
        name: newProjectForm.name.trim(),
        description: newProjectForm.description.trim(),
        scope,
        tasks: [],
        member,
      };

      const created = await createProject(accessToken, payload);

      toast.success("Project created successfully.");
      setShowCreateModal(false);
      setNewProjectForm({
        name: "",
        description: "",
        scopeText: "",
        memberUser: "",
        memberRole: "developer",
      });

      if (created) {
        setProjects((prev) => [created, ...prev]);
        setTotal((prev) => prev + 1);
      }
      setReloadKey((prev) => prev + 1);
    } catch (err) {
      setCreateProjectError(err.message || "Failed to create project.");
    } finally {
      setCreatingProject(false);
    }
  };

  return (
    <DashboardLayout
      title="Projects"
      description="Track and manage projects, scopes, and team assignments."
      footerNote="Project management panel"
      actions={
        <Button
          type="button"
          onClick={() => {
            setCreateProjectError("");
            setShowCreateModal(true);
          }}
        >
          <PlusIcon data-icon="inline-start" />
          Add Project
        </Button>
      }
    >
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_14rem_auto]">
            <FormField label="Search">
              <Input
                type="text"
                placeholder="Search by name or project ID..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
              />
            </FormField>

            <FormField label="Status">
              <NativeSelect
                className="w-full"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <NativeSelectOption value="all">
                  All statuses
                </NativeSelectOption>
                <NativeSelectOption value="pending">
                  Pending
                </NativeSelectOption>
                <NativeSelectOption value="active">Active</NativeSelectOption>
                <NativeSelectOption value="completed">
                  Completed
                </NativeSelectOption>
              </NativeSelect>
            </FormField>

            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear Filter
            </Button>
          </div>

          <ListState
            loading={loadingProjects}
            loadingLabel="Loading projects..."
            error={projectsError}
            emptyMessage={
              filteredProjects.length === 0 ? "No projects found." : ""
            }
          />

          {!loadingProjects &&
          !projectsError &&
          filteredProjects.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project ID</TableHead>
                    <TableHead>Project Name</TableHead>
                    <TableHead>Created Date</TableHead>
                    <TableHead>Updated Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProjects.map((project) => {
                    const projectId = project._id || project.id;
                    return (
                      <TableRow
                        key={projectId}
                        className="cursor-pointer outline-none focus-visible:bg-muted"
                        onClick={() =>
                          navigate(`/dashboard/projects/${projectId}`)
                        }
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            navigate(`/dashboard/projects/${projectId}`);
                          }
                        }}
                      >
                        <TableCell>
                          <code className="font-mono text-xs text-muted-foreground">
                            {projectId || "-"}
                          </code>
                        </TableCell>
                        <TableCell>
                          <Link
                            to={`/dashboard/projects/${projectId}`}
                            className="font-semibold hover:underline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {project.name || "-"}
                          </Link>
                        </TableCell>
                        <TableCell>{formatDate(project.createdAt)}</TableCell>
                        <TableCell>{formatDate(project.updatedAt)}</TableCell>
                        <TableCell>
                          <StatusBadge status={project.status}>
                            {formatStatus(project.status)}
                          </StatusBadge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <PaginationBar
                summary={`Page ${page} of ${totalPages}`}
                previousDisabled={page <= 1}
                nextDisabled={page >= totalPages}
                onPrevious={() => setPage((p) => p - 1)}
                onNext={() => setPage((p) => p + 1)}
              />
            </>
          ) : null}
        </CardContent>
      </Card>

      <AppDialog
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        busy={creatingProject}
        title="Create Project"
      >
        <form className="flex flex-col gap-4" onSubmit={handleCreateProject}>
          <FormField label="Project Name *">
            <Input
              type="text"
              value={newProjectForm.name}
              onChange={(e) =>
                setNewProjectForm((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
              placeholder="e.g. Created Project new112"
              required
            />
          </FormField>

          <FormField label="Description">
            <Input
              type="text"
              value={newProjectForm.description}
              onChange={(e) =>
                setNewProjectForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="e.g. test"
            />
          </FormField>

          <FormField label="Project Scope (one item per line)">
            <Textarea
              rows={3}
              value={newProjectForm.scopeText}
              onChange={(e) =>
                setNewProjectForm((prev) => ({
                  ...prev,
                  scopeText: e.target.value,
                }))
              }
              placeholder={"-testing new version\n-update new version"}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <FormField label="Initial Member (User ID)">
              <Input
                type="text"
                value={newProjectForm.memberUser}
                onChange={(e) =>
                  setNewProjectForm((prev) => ({
                    ...prev,
                    memberUser: e.target.value,
                  }))
                }
                placeholder="e.g. 667c37eb6bb65f95c11e2418"
              />
            </FormField>

            <FormField label="Role">
              <NativeSelect
                className="w-full"
                value={newProjectForm.memberRole}
                onChange={(e) =>
                  setNewProjectForm((prev) => ({
                    ...prev,
                    memberRole: e.target.value,
                  }))
                }
              >
                <NativeSelectOption value="developer">
                  Developer
                </NativeSelectOption>
                <NativeSelectOption value="manager">
                  Manager
                </NativeSelectOption>
                <NativeSelectOption value="designer">
                  Designer
                </NativeSelectOption>
                <NativeSelectOption value="tester">Tester</NativeSelectOption>
                <NativeSelectOption value="lead">Lead</NativeSelectOption>
              </NativeSelect>
            </FormField>
          </div>

          <FormError>{createProjectError}</FormError>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowCreateModal(false)}
              disabled={creatingProject}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creatingProject}>
              {creatingProject ? "Creating..." : "Create Project"}
            </Button>
          </DialogFooter>
        </form>
      </AppDialog>
    </DashboardLayout>
  );
}

export default ProjectsPage;
