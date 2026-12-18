import { Link } from "react-router-dom";
import { Bot } from "lucide-react";
import assistantGif from "../../../assets/images/AI.gif";
import "./FloatingBIAnalyst.css";

export default function FloatingBIAnalyst({ drawerOpen }) {
  return (
    <Link
      to="/bi-analyst"
      aria-label="Open BI Analyst"
      title="Open BI Analyst"
      className={`fixed bottom-5 right-4 sm:right-6 ${drawerOpen ? "hidden md:block" : "block"} z-30 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500`}
    >
      <span className="floating-bi-analyst">
        <img src={assistantGif} alt="" className="floating-bi-analyst__gif" />
        <Bot className="floating-bi-analyst__still" aria-hidden="true" />
      </span>
      <span className="floating-bi-analyst__label">BI Analyst</span>
    </Link>
  );
}
