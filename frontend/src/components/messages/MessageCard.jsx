import { MessageSquare, Calendar, User, FileText } from "lucide-react";
import MessageStatus from "./MessageStatus";

function MessageCard({ message, onView }) {
  return (
    <article className="surface-card">
      <div className="flex justify-between items-start gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#F3EAE7] flex items-center justify-center">
            <MessageSquare size={21} className="text-[#4A342F]" />
          </div>

          <div>
            <h3 className="card-title">
              {message.source || "Unknown source"}
            </h3>

            <p className="text-xs text-[#756C70] mt-1">
              {message.sender || "Unknown sender"}
            </p>
          </div>
        </div>

        <MessageStatus status={message.status} />
      </div>

      <p className="text-sm text-[#62565F] leading-6 mt-5 line-clamp-3">
        {message.content}
      </p>

      {Array.isArray(message.extractedFacts) && message.extractedFacts.length > 0 && (
        <p className="mt-3 text-xs font-medium text-[#4A342F]">
          {message.extractedFacts.length} linked extracted fact(s)
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4 mt-5 pt-4 border-t border-[#EAE3E4]">
        <span className="flex items-center gap-1.5 text-xs text-[#756C70]">
          <Calendar size={14} />
          {message.receivedAt ||
            message.date ||
            message.createdAt ||
            message.created_at ||
            "Date unavailable"}
        </span>

        {message.sender && (
          <span className="flex items-center gap-1.5 text-xs text-[#756C70]">
            <User size={14} />
            {message.sender}
          </span>
        )}

        <button
          type="button"
          onClick={() => onView?.(message)}
          className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-[#4A342F] hover:text-[#9F95A6]"
        >
          <FileText size={14} />
          View Details
        </button>
      </div>
    </article>
  );
}

export default MessageCard;
