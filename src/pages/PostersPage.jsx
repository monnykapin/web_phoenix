import { useCallback, useEffect, useRef, useState } from "react";
import { CornerLeftUpIcon, FolderIcon } from "lucide-react";
import ConfirmDialog from "@/components/ConfirmDialog";
import FormError from "@/components/FormError";
import FormField from "@/components/FormField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import DashboardLayout from "../components/DashboardLayout";
import { toast } from "../lib/toast";
import {
  browseFolders,
  fetchScan,
  startScan,
  stopScan,
} from "../services/posters";

// Slow enough to stay well inside the API's rate limit
const POLL_MS = 3000;
const MAX_LINES = 5000;

const OPTIONS = [
  ["createNfo", "Create NFO", "Write a Plex .nfo file where one is missing."],
  ["updateNfo", "Update NFO", "Rewrite .nfo files that already exist."],
  ["rename", "Rename videos", "Rename video files to the movie code."],
  [
    "preview",
    "Preview renames only",
    "List the renames without doing them. Posters and .nfo files are still written.",
  ],
];

const IDLE_SCAN = { running: false, stopped: false, error: null, logs: [] };

function useScan() {
  const [scan, setScan] = useState(IDLE_SCAN);
  const [error, setError] = useState("");
  // Bumping this restarts polling from the first log line
  const [run, setRun] = useState(0);

  useEffect(() => {
    let active = true;
    let timer;
    let since = 0;

    const poll = async () => {
      let again;
      try {
        const data = await fetchScan(since);
        if (!active) return;
        // A smaller `next` means the server restarted and began a new log
        const restart = since === 0 || data.next < since;
        since = data.next;
        setScan((previous) => ({
          ...data,
          logs: (restart ? data.logs : [...previous.logs, ...data.logs]).slice(
            -MAX_LINES,
          ),
        }));
        setError("");
        again = data.running;
      } catch (requestError) {
        if (!active) return;
        setError(requestError.message);
        again = requestError.status !== 403;
      }
      if (again) timer = setTimeout(poll, POLL_MS);
    };

    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [run]);

  const refresh = useCallback(() => {
    setScan(IDLE_SCAN);
    setRun((value) => value + 1);
  }, []);

  return { scan, error, refresh };
}

// `target` is the folder that gets scanned, typed or clicked
function FolderPicker({ target, onTargetChange }) {
  // A new object each time, so opening the same path again retries it
  const [opened, setOpened] = useState({ path: "" });
  const [result, setResult] = useState({ opened: null });

  useEffect(() => {
    let active = true;
    browseFolders(opened.path).then(
      (data) => {
        if (!active) return;
        setResult({ opened, data });
        // Show the server's spelling, unless the user has typed on since
        onTargetChange((typed) =>
          typed === opened.path ? data.currentPath : typed,
        );
      },
      (error) => active && setResult({ opened, error: error.message }),
    );
    return () => {
      active = false;
    };
  }, [opened, onTargetChange]);

  const loading = result.opened !== opened;
  const { data: listing, error } = loading ? {} : result;

  const open = (path) => {
    onTargetChange(path);
    setOpened({ path });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Folder</CardTitle>
        <CardDescription>
          Type a folder or pick one below. Leave empty for the whole media
          folder.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            open(target);
          }}
        >
          <FormField label="Target folder" className="flex-1">
            <Input
              value={target}
              placeholder="Movies/ADN-735"
              spellCheck={false}
              onChange={(event) => onTargetChange(event.target.value)}
            />
          </FormField>
          <Button type="submit" variant="outline">
            Open
          </Button>
        </form>
        <FormError>{error}</FormError>
        {opened.path ? (
          <Button
            type="button"
            variant="outline"
            className="self-start"
            // Also the way out of a folder that no longer exists
            onClick={() => open(error ? "" : (listing?.parentPath ?? ""))}
          >
            <CornerLeftUpIcon />
            Up one level
          </Button>
        ) : null}

        {loading ? (
          <div role="status" className="flex flex-col gap-2">
            <span className="sr-only">Loading folders</span>
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
        ) : null}

        {!loading && !error ? (
          listing.directories.length ? (
            <ul className="max-h-72 overflow-y-auto rounded-lg border">
              {listing.directories.map((directory) => (
                <li key={directory.path}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-left outline-none hover:bg-muted focus-visible:bg-muted"
                    onClick={() => open(directory.path)}
                  >
                    <FolderIcon
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span className="break-all">{directory.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No subfolders.</p>
          )
        ) : null}
      </CardContent>
    </Card>
  );
}

function ScanLog({ scan }) {
  const boxRef = useRef(null);
  const pinned = useRef(true);

  // Follow new lines unless the reader has scrolled up
  useEffect(() => {
    const box = boxRef.current;
    if (box && pinned.current) box.scrollTop = box.scrollHeight;
  }, [scan.logs]);

  const status = scan.running
    ? "Running"
    : scan.error
      ? "Failed"
      : scan.stopped
        ? "Stopped"
        : scan.logs.length
          ? "Finished"
          : "Idle";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Scan log
          <Badge variant={scan.error ? "destructive" : "secondary"}>
            {scan.running ? <Spinner /> : null}
            {status}
          </Badge>
        </CardTitle>
        {scan.directory != null ? (
          <CardDescription className="break-all">
            Folder: {scan.directory || "Whole media folder"}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent>
        <div
          ref={boxRef}
          role="log"
          tabIndex={0}
          className="h-96 overflow-auto rounded-lg border bg-muted p-3 font-mono text-xs whitespace-pre-wrap break-all"
          onScroll={({ currentTarget: box }) => {
            pinned.current =
              box.scrollHeight - box.scrollTop - box.clientHeight < 24;
          }}
        >
          {scan.logs.length ? scan.logs.join("\n") : "No scan output yet."}
        </div>
      </CardContent>
    </Card>
  );
}

function PostersPage() {
  const { scan, error, refresh } = useScan();
  const [folder, setFolder] = useState("");
  const [options, setOptions] = useState({
    createNfo: true,
    updateNfo: false,
    rename: false,
    preview: true,
  });
  const [busy, setBusy] = useState(false);
  const [confirmRename, setConfirmRename] = useState(false);

  const start = async () => {
    setConfirmRename(false);
    setBusy(true);
    try {
      await startScan({ directory: folder, ...options });
      toast.success("Scan started");
      refresh();
    } catch (requestError) {
      toast.danger(requestError.message);
      // Someone else's scan is running: show its log
      if (requestError.status === 409) refresh();
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    setBusy(true);
    try {
      const data = await stopScan();
      toast.info(data?.msg || "Stopping");
    } catch (requestError) {
      toast.danger(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    if (options.rename && !options.preview) setConfirmRename(true);
    else start();
  };

  return (
    <DashboardLayout
      title="Download Poster"
      kicker="Media"
      description="Download posters and fanart for the movie folders in your media library."
      footerNote="Poster scanner"
    >
      <FormError>{error}</FormError>

      <div className="grid gap-4 lg:grid-cols-2">
        <FolderPicker target={folder} onTargetChange={setFolder} />

        <Card>
          <CardHeader>
            <CardTitle>Options</CardTitle>
            <CardDescription>
              Scans the selected folder and its subfolders for names like
              ADN-735.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="flex flex-col gap-3" onSubmit={submit}>
              {OPTIONS.map(([key, label, hint]) => (
                <label key={key} className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                    checked={options[key]}
                    disabled={key === "preview" && !options.rename}
                    onChange={(event) =>
                      setOptions((previous) => ({
                        ...previous,
                        [key]: event.target.checked,
                      }))
                    }
                  />
                  <span>
                    <span className="block font-medium">{label}</span>
                    <span className="text-muted-foreground">{hint}</span>
                  </span>
                </label>
              ))}
              <div className="flex gap-2 pt-1">
                <Button type="submit" disabled={busy || scan.running}>
                  Start download
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={busy || !scan.running}
                  onClick={stop}
                >
                  Stop
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <ScanLog scan={scan} />

      {confirmRename ? (
        <ConfirmDialog
          title="Rename video files?"
          description={`Video files in ${folder || "the whole media folder"} will be renamed on the server. Turn on "Preview renames only" to check them first.`}
          confirmLabel="Rename and download"
          destructive
          onClose={() => setConfirmRename(false)}
          onConfirm={start}
        />
      ) : null}
    </DashboardLayout>
  );
}

export default PostersPage;
