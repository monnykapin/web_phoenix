import { InboxIcon } from "lucide-react";
import FormError from "@/components/FormError";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

// Loading, error and empty states for the list pages.
function ListState({ loading, loadingLabel, error, emptyMessage }) {
  return (
    <>
      {loading ? (
        <div className="flex flex-col gap-2" role="status">
          <span className="sr-only">{loadingLabel}</span>
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-11 w-full" />
          ))}
        </div>
      ) : null}

      <FormError>{error}</FormError>

      {!loading && !error && emptyMessage ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <InboxIcon />
            </EmptyMedia>
            <EmptyTitle>{emptyMessage}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : null}
    </>
  );
}

export default ListState;
