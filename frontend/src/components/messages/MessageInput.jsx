import { useState } from "react";
import { Send } from "lucide-react";
import Button from "../common/Button";

function MessageInput({ onSubmit, loading = false }) {
  const [content, setContent] = useState("");
  const [sender, setSender] = useState("");
  const [source, setSource] = useState("Manual entry");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!content.trim()) return;

    const accepted = await onSubmit?.({
      content: content.trim(),
      source,
      sender: sender.trim() || undefined,
    });

    if (accepted !== false) {
      setContent("");
      setSender("");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="surface-card"
    >
      <div className="mb-5">
        <h2 className="card-title">Submit a message</h2>
        <p className="card-description">Add a sourced report for backend processing.</p>
      </div>

      <div className="form-stack">
        <label className="form-field">
          <span className="form-label">Message source</span>
          <select
            value={source}
            onChange={(event) => setSource(event.target.value)}
            className="form-control"
          >
            <option>Manual entry</option>
            <option>WhatsApp</option>
            <option>Email</option>
            <option>Government notice</option>
            <option>Relief organization report</option>
            <option>Volunteer update</option>
            <option>Shelter report</option>
            <option>Medical update</option>
          </select>
        </label>
        <label className="form-field">
          <span className="form-label">Source / sender (optional)</span>
          <input
            value={sender}
            onChange={(event) => setSender(event.target.value)}
            className="form-control"
            placeholder="Organization or sender name"
          />
        </label>
        <label className="form-field">
          <span className="form-label">Message content</span>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Enter the report exactly as received. Include source context when available."
            rows={5}
            required
            className="form-control"
          />
        </label>
      </div>

      <div className="mt-4 flex justify-end">
        <Button
          type="submit"
          icon={Send}
          loading={loading}
          disabled={!content.trim()}
        >
          Submit message
        </Button>
      </div>
    </form>
  );
}

export default MessageInput;
