import { ArrowUpRight, LoaderCircle, Plus, RefreshCw } from "lucide-react";

function PageHeader({
  eyebrow,
  title,
  description,
  actionLabel,
  onAction,
  actionDisabled = false,
  loading = false,
  actionIcon: ActionIcon,
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
      {/* Heading */}
      <div>
        {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
        <h1 className="page-title">
          {title}
        </h1>

        {description && <p className="page-description">{description}</p>}
      </div>

      {/* Optional Action Button */}
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          disabled={actionDisabled || loading || !onAction}
          className="button button-primary"
        >
          {loading ? (
            <LoaderCircle size={16} className="loading-indicator" />
          ) : ActionIcon ? (
            <ActionIcon size={16} />
          ) : actionLabel.toLowerCase().includes("refresh") ? (
            <RefreshCw size={15} />
          ) : (
            <Plus size={17} />
          )}
          {actionLabel}
          {!loading && <ArrowUpRight size={15} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}

export default PageHeader;
