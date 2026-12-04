import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  XCircle,
} from "lucide-react";
import Badge from "../common/Badge";

function MessageStatus({ status = "pending" }) {
  const statusConfig = {
    received: {
      label: "Received",
      variant: "info",
      icon: Clock,
    },
    pending: {
      label: "Pending",
      variant: "default",
      icon: Clock,
    },
    processing: {
      label: "Processing",
      variant: "info",
      icon: Loader2,
    },
    processed: {
      label: "Processed",
      variant: "success",
      icon: CheckCircle2,
    },
    rejected: {
      label: "Rejected",
      variant: "danger",
      icon: XCircle,
    },
    conflict: {
      label: "Conflict",
      variant: "warning",
      icon: AlertTriangle,
    },
  };

  const normalizedStatus = String(status || "pending").toLowerCase();
  const config = statusConfig[normalizedStatus] || {
    label: status || "Status unavailable",
    variant: "default",
    icon: Clock,
  };
  const Icon = config.icon;

  return (
    <Badge variant={config.variant}>
      <span className="flex items-center gap-1.5">
        <Icon
          size={13}
          className={normalizedStatus === "processing" ? "loading-indicator" : ""}
        />
        {config.label}
      </span>
    </Badge>
  );
}

export default MessageStatus;
