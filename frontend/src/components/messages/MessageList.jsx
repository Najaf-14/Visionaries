import MessageCard from "./MessageCard";
import EmptyState from "../common/EmptyState";
import Loader from "../common/Loader";

function MessageList({ messages = [], onView, loading = false }) {
  if (loading && messages.length === 0) {
    return <Loader message="Loading messages from the backend..." />;
  }

  if (messages.length === 0) {
    return (
      <EmptyState
        title="No messages available"
        description="Upload a message file or enter a new relief update to get started."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {messages.map((message) => (
        <MessageCard key={message.id} message={message} onView={onView} />
      ))}
    </div>
  );
}

export default MessageList;
