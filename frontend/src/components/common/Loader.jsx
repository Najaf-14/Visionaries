import { Loader2 } from "lucide-react";

function Loader({ message = "Loading...", fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? "min-h-screen" : "py-12"
      }`}
    >
      <Loader2 size={36} className="animate-spin text-[#4A342F]" />

      <p className="text-sm font-medium text-[#756C70]">{message}</p>
    </div>
  );
}

export default Loader;
