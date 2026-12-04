import { useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw, Workflow } from "lucide-react";
import FileUploader from "../components/messages/FileUploader";
import MessageInput from "../components/messages/MessageInput";
import MessageList from "../components/messages/MessageList";
import Modal from "../components/common/Modal";
import Button from "../components/common/Button";
import PageHeader from "../components/layout/PageHeader";
import useMessages from "../hooks/useMessages";
import formatDate from "../utils/formatDate";

function Messages() {
  const {
    messages,
    messagesLoaded,
    loading,
    error,
    loadMessages,
    submitMessage,
    uploadFile,
    processMessages,
  } = useMessages();
  useEffect(() => {
    if (!messagesLoaded) void loadMessages();
  }, [loadMessages, messagesLoaded]);

  const [selectedMessage, setSelectedMessage] = useState(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const pendingMessages = useMemo(
    () => messages.filter((message) => message.status !== "processed"),
    [messages],
  );

  const handleSubmit = async (message) => {
    setNotice("");
    setActionError("");
    try {
      const result = await submitMessage(message);
      setNotice(
        result?.message?.id
          ? "Message saved to the backend. Process it when ready."
          : "Message submission was acknowledged by the backend.",
      );
      return true;
    } catch (requestError) {
      setActionError(requestError.message);
      return false;
    }
  };

  const handleUpload = async (file) => {
    setNotice("");
    setActionError("");
    try {
      const result = await uploadFile(file);
      setNotice(
        `Uploaded ${result?.fileName || "file"}; ${
          typeof result?.messageCount === "number"
            ? result.messageCount
            : "an unknown number of"
        } message records added. Process them when ready.`,
      );
      return true;
    } catch (requestError) {
      setActionError(requestError.message);
      return false;
    }
  };

  const handleProcess = async () => {
    setNotice("");
    setActionError("");
    try {
      const result = await processMessages();
      const processedCount = Array.isArray(result?.processedMessages)
        ? result.processedMessages.length
        : null;
      const planStatus = result?.plan?.status;
      setNotice(
        `Processing completed${
          processedCount === null ? "" : ` for ${processedCount} message(s)`
        }${planStatus ? `. Plan status: ${planStatus}` : ""}.`,
      );
    } catch (requestError) {
      setActionError(requestError.message);
    }
  };

  const handleRefresh = async () => {
    setActionError("");
    setNotice("");
    await loadMessages();
  };

  return (
    <div className="page-content">
      <PageHeader
        eyebrow="Information intake"
        title="Incoming messages"
        description="Capture reports from response teams and review source-backed updates before they influence a plan."
      />

      {(actionError || error) && <p className="inline-error" role="alert"><AlertCircle size={16} />{actionError || error}</p>}
      {notice && <p className="inline-success" role="status">{notice}</p>}

      <div className="data-notice">
        <AlertCircle size={15} />
        Submissions and processing require a running backend. This interface will not mark a message as saved unless the server confirms it.
      </div>

      <div className="content-columns">
        <div className="form-stack">
          <MessageInput onSubmit={handleSubmit} loading={loading} />
          <FileUploader onUpload={handleUpload} loading={loading} />
        </div>
        <section className="surface-card">
          <div className="card-heading">
            <div>
              <h2 className="card-title">Collection status</h2>
              <p className="card-description">Messages returned from the configured API</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={RefreshCw}
              loading={loading}
              onClick={handleRefresh}
            >
              Refresh
            </Button>
          </div>
          <p className="stat-value">
            {messagesLoaded ? messages.length.toLocaleString() : "—"}
          </p>
          <p className="stat-description">
            {messagesLoaded
              ? messages.length
                ? "Backend records currently available"
                : "No messages are stored in the backend"
              : "Message records have not loaded"}
          </p>
          <div className="data-notice mt-5">
            <Workflow size={15} />
            Processing is initiated only by an explicit request.
          </div>
          <Button
            className="mt-4"
            variant="secondary"
            icon={Workflow}
            loading={loading}
            disabled={pendingMessages.length === 0}
            onClick={handleProcess}
            title={
              pendingMessages.length === 0
                ? "There are no pending messages to process"
                : undefined
            }
          >
            Process pending messages
          </Button>
        </section>
      </div>

      <section className="page-content">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="page-eyebrow">Source records</p>
            <h2 className="card-title">Collected messages</h2>
          </div>
          <span className="text-xs text-[#756C70]">
            {messagesLoaded ? `${messages.length} loaded` : "Not loaded"}
          </span>
        </div>
        <MessageList
          messages={messages}
          onView={setSelectedMessage}
          loading={loading && !messagesLoaded}
        />
      </section>

      <Modal
        isOpen={Boolean(selectedMessage)}
        onClose={() => setSelectedMessage(null)}
        title="Message details"
        size="lg"
      >
        {selectedMessage && (
          <div className="form-stack">
            <div className="setting-row">
              <span className="setting-label">Source</span>
              <span className="setting-value">{selectedMessage.source || "Not provided"}</span>
            </div>
            <div className="setting-row">
              <span className="setting-label">Sender</span>
              <span className="setting-value">{selectedMessage.sender || "Not provided"}</span>
            </div>
            <div className="setting-row">
              <span className="setting-label">Received</span>
              <span className="setting-value">
                {formatDate(
                  selectedMessage.receivedAt ||
                    selectedMessage.createdAt ||
                    selectedMessage.created_at ||
                    selectedMessage.date,
                  { includeTime: true },
                )}
              </span>
            </div>
            <div className="setting-row">
              <span className="setting-label">Processing</span>
              <span className="setting-value">{selectedMessage.status || "Not reported"}</span>
            </div>
            <pre className="trace-pre">{selectedMessage.content || "No message content was returned."}</pre>
            <section>
              <div className="card-heading">
                <div>
                  <h3 className="card-title">Extracted facts</h3>
                  <p className="card-description">Values retain their source wording, evidence, and confidence.</p>
                </div>
              </div>
              {Array.isArray(selectedMessage.extractedFacts) &&
              selectedMessage.extractedFacts.length > 0 ? (
                <div className="space-y-3">
                  {selectedMessage.extractedFacts.map((fact, index) => (
                    <article
                      className="rounded-xl border border-[#EAE3E4] p-4"
                      key={fact.id || index}
                    >
                      <p className="text-sm font-semibold text-[#0B0808]">
                        {fact.resourceName || fact.category || "Reported fact"}:{" "}
                        {fact.value === null || fact.value === undefined
                          ? "Unknown"
                          : `${fact.isApproximate ? "Approximately " : ""}${fact.value}${fact.unit ? ` ${fact.unit}` : ""}`}
                      </p>
                      <p className="mt-1 text-xs text-[#756C70]">
                        {[fact.category, fact.location, fact.source, fact.sourceAuthority]
                          .filter(Boolean)
                          .join(" · ") || "Source details unavailable"}
                      </p>
                      <p className="mt-2 text-xs text-[#756C70]">
                        Confidence: {fact.confidence ?? "Unknown"} · Report timestamp:{" "}
                        {fact.timestamp || "Not provided"}
                      </p>
                      {Array.isArray(fact.evidence) && fact.evidence.length > 0 && (
                        <blockquote className="mt-3 border-l-2 border-[#9F95A6] pl-3 text-sm text-[#62565F]">
                          {fact.evidence.join(" … ")}
                        </blockquote>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#756C70]">
                  {selectedMessage.status === "processed"
                    ? "No extracted facts are linked to this message."
                    : "Process this message to retrieve extracted facts."}
                </p>
              )}
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default Messages;
