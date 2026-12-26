import { useState } from "react";
import { Shield, Download, Trash2, AlertTriangle } from "lucide-react";
import api from "../api/client";

export default function DataPrivacy() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");

  const exportData = async () => {
    setBusy(true);
    setMsg("");
    try {
      const res = await api.get("/api/users/export");
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "lifesync-export.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setMsg("Could not export your data. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const deleteAccount = async () => {
    setBusy(true);
    setMsg("");
    try {
      await api.delete("/api/users/me", { data: { password } });
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.assign("/");
    } catch (err) {
      setMsg(err.response?.data?.message || "Could not delete your account.");
      setBusy(false);
    }
  };

  return (
    <section className="ls-profile-card ls-privacy-card" aria-label="Your data">
      <div className="ls-privacy-head">
        <div className="ls-privacy-icon" aria-hidden="true">
          <Shield size={19} />
        </div>
        <div>
          <h2 className="ls-card-heading">Your data</h2>
          <p className="ls-card-sub">
            Download everything LifeSync stores about you, or permanently delete your account.
          </p>
        </div>
      </div>

      <div className="ls-privacy-export-row">
        <button
          type="button"
          className="ls-btn ls-btn-secondary"
          onClick={exportData}
          disabled={busy}
        >
          <Download size={15} aria-hidden="true" />
          <span>Download my data (JSON)</span>
        </button>
      </div>

      <div className="ls-danger-zone">
        <div className="ls-danger-head">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>Danger zone</span>
        </div>

        {!confirming ? (
          <button
            type="button"
            className="ls-btn ls-btn-danger"
            onClick={() => setConfirming(true)}
            disabled={busy}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Delete my account</span>
          </button>
        ) : (
          <div className="ls-danger-confirm">
            <label htmlFor="del-pw" className="ls-danger-label">
              Confirm your password. This cannot be undone.
            </label>
            <input
              id="del-pw"
              type="password"
              className="ls-danger-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
            <div className="ls-danger-actions">
              <button
                type="button"
                className="ls-btn ls-btn-danger"
                onClick={deleteAccount}
                disabled={busy || !password}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Permanently delete</span>
              </button>
              <button
                type="button"
                className="ls-btn ls-btn-ghost"
                onClick={() => {
                  setConfirming(false);
                  setPassword("");
                }}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {msg && (
        <p className="ls-privacy-alert" role="alert">
          {msg}
        </p>
      )}
    </section>
  );
}
