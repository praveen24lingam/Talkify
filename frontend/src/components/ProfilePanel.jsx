import { useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import api from "../api/axios";

export default function ProfilePanel({ onClose }) {
  const { user, logout, updateUser } = useContext(AuthContext);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [tempName, setTempName] = useState(user.fullName);
  const [saving, setSaving] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(localStorage.getItem("theme") === "dark");
  const [savingSettings, setSavingSettings] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    setTempName(user.fullName);
  }, [user.fullName]);

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to log out?")) {
      logout();
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const res = await api.post("/api/users/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      updateUser(res.data);
    } catch (err) {
      console.error("Upload failed", err);
      // Fallback message if credentials are not yet set
      if (err.response?.status === 500) {
        alert("Cloudinary upload failed. Please ensure credentials are set in .env");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleThemeToggle = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    localStorage.setItem("theme", next ? "dark" : "light");
    if (next) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleSettingsChange = async (key, value) => {
    setSavingSettings(true);
    try {
      const res = await api.put("/api/users/settings", { [key]: value });
      updateUser(res.data);
    } catch (err) {
      console.error("Settings update failed", err);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveName = async () => {
    if (!tempName.trim()) return;
    setSaving(true);
    try {
      const res = await api.put("/api/users/profile", { fullName: tempName });
      updateUser(res.data);
      setIsEditing(false);
    } catch (err) {
      console.error("Profile update failed", err);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (
      !passwordData.currentPassword ||
      !passwordData.newPassword ||
      !passwordData.confirmNewPassword
    ) {
      alert("Please fill all password fields");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmNewPassword) {
      alert("New passwords do not match");
      return;
    }

    setSavingPassword(true);
    try {
      await api.put("/api/users/password", {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
      alert("Password updated");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update password");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) {
      alert("Enter your password to delete account");
      return;
    }

    if (!window.confirm("This will permanently delete your account and chats. Continue?")) {
      return;
    }

    setDeletingAccount(true);
    try {
      await api.delete("/api/users/account", { data: { password: deletePassword } });
      logout();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete account");
    } finally {
      setDeletingAccount(false);
    }
  };

  const initials = user.fullName.charAt(0).toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Dark backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 transition-opacity"
        onClick={onClose}
      ></div>

      {/* Slide-in panel */}
      <div className="relative w-full md:w-80 bg-surface h-full flex flex-col shadow-xl animate-[slideIn_0.2s_ease-out]">
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes slideIn {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
        `}} />

        {/* Header */}
        <div className="h-16 bg-headerBg flex items-center gap-4 px-4 text-headerText flex-shrink-0">
          <button onClick={onClose} className="hover:bg-black/10 p-2 rounded-full transition-colors cursor-pointer">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <h1 className="text-xl font-semibold tracking-wide">Profile</h1>
        </div>

        {/* Content */}
        <div className="flex-1 bg-background overflow-y-auto">
          {/* Avatar + Name Section */}
          <div className="bg-surface py-8 flex flex-col items-center justify-center shadow-sm">
            <div
              className="relative cursor-pointer"
              onClick={() => fileInputRef.current.click()}
            >
              {user.avatar ? (
                <img 
                  src={user.avatar} 
                  alt={user.fullName} 
                  className="w-20 h-20 rounded-full object-cover border-2 border-surfaceElevated"
                />
              ) : (
                <div className="w-20 h-20 rounded-full bg-accent text-white flex items-center justify-center font-bold text-3xl border-2 border-surfaceElevated">
                  {initials}
                </div>
              )}
              
              {uploading && (
                <div className="absolute inset-0 bg-black/30 rounded-full flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-white border-t-transparent animate-spin rounded-full"></div>
                </div>
              )}
            </div>

            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden" 
            />
            
            <p className="mt-3 text-accent text-[13px] font-medium">
              {uploading ? "Uploading..." : "Click avatar to change photo"}
            </p>

            {!isEditing ? (
              <div className="mt-4 flex flex-col items-center w-full px-6">
                <h2 className="text-lg font-semibold text-textPrimary text-center">{user.fullName}</h2>
                <p className="text-[13px] text-textSecondary text-center">{user.email}</p>
                <div className="flex items-center gap-1 mt-2 text-sm text-textSecondary mb-6">
                  <div className="w-2 h-2 bg-success rounded-full"></div>
                  Online
                </div>
                
                <button 
                  onClick={() => setIsEditing(true)}
                  className="w-full py-2.5 bg-accent text-white rounded-xl font-medium hover:bg-accentHover transition-colors shadow-sm"
                >
                  Edit Name
                </button>
              </div>
            ) : (
              <div className="mt-4 w-full px-6 flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-textSecondary text-[11px] font-bold uppercase tracking-wider ml-1">Full Name</label>
                  <input 
                    type="text" 
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-4 py-2.5 outline-none focus:border-accent text-textPrimary text-sm transition-colors"
                    autoFocus
                  />
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={handleSaveName}
                    disabled={saving || !tempName.trim()}
                    className="flex-1 py-2 bg-accent text-white rounded-lg text-sm font-semibold hover:bg-accentHover disabled:opacity-50 transition-colors"
                  >
                    {saving ? "Saving..." : "Save"}
                  </button>
                  <button 
                    onClick={() => { setIsEditing(false); setTempName(user.fullName); }}
                    disabled={saving}
                    className="flex-1 py-2 bg-surfaceElevated text-textPrimary rounded-lg text-sm font-semibold hover:bg-border transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Settings */}
          <div className="mt-4 bg-surface px-5 py-4 shadow-sm">
            <h3 className="text-sm font-bold text-textSecondary uppercase tracking-wider mb-3">
              Settings
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-textPrimary">Dark mode</span>
                <button
                  onClick={handleThemeToggle}
                  className={`w-12 h-7 rounded-full transition-colors relative ${
                    isDarkMode ? "bg-accent" : "bg-border"
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
                      isDarkMode ? "translate-x-5" : "translate-x-0"
                    }`}
                  ></span>
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-textPrimary">Show last seen</span>
                <button
                  onClick={() => handleSettingsChange("showLastSeen", !user.showLastSeen)}
                  disabled={savingSettings}
                  className={`w-12 h-7 rounded-full transition-colors relative ${
                    user.showLastSeen ? "bg-accent" : "bg-border"
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
                      user.showLastSeen ? "translate-x-5" : "translate-x-0"
                    }`}
                  ></span>
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-textPrimary">Read receipts</span>
                <button
                  onClick={() =>
                    handleSettingsChange("showReadReceipts", !user.showReadReceipts)
                  }
                  disabled={savingSettings}
                  className={`w-12 h-7 rounded-full transition-colors relative ${
                    user.showReadReceipts ? "bg-accent" : "bg-border"
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
                      user.showReadReceipts ? "translate-x-5" : "translate-x-0"
                    }`}
                  ></span>
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-textPrimary">Message sound</span>
                <button
                  onClick={() => handleSettingsChange("soundEnabled", !user.soundEnabled)}
                  disabled={savingSettings}
                  className={`w-12 h-7 rounded-full transition-colors relative ${
                    user.soundEnabled ? "bg-accent" : "bg-border"
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${
                      user.soundEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  ></span>
                </button>
              </div>
            </div>
          </div>

          {/* Change Password */}
          <div className="mt-4 bg-surface px-5 py-4 shadow-sm">
            <h3 className="text-sm font-bold text-textSecondary uppercase tracking-wider mb-3">
              Change Password
            </h3>
            <div className="flex flex-col gap-2.5">
              <input
                type="password"
                value={passwordData.currentPassword}
                onChange={(e) =>
                  setPasswordData((prev) => ({ ...prev, currentPassword: e.target.value }))
                }
                placeholder="Current password"
                className="w-full bg-background border border-border rounded-xl px-4 py-2.5 outline-none focus:border-accent text-textPrimary text-sm"
              />
              <input
                type="password"
                value={passwordData.newPassword}
                onChange={(e) =>
                  setPasswordData((prev) => ({ ...prev, newPassword: e.target.value }))
                }
                placeholder="New password"
                className="w-full bg-background border border-border rounded-xl px-4 py-2.5 outline-none focus:border-accent text-textPrimary text-sm"
              />
              <input
                type="password"
                value={passwordData.confirmNewPassword}
                onChange={(e) =>
                  setPasswordData((prev) => ({ ...prev, confirmNewPassword: e.target.value }))
                }
                placeholder="Confirm new password"
                className="w-full bg-background border border-border rounded-xl px-4 py-2.5 outline-none focus:border-accent text-textPrimary text-sm"
              />
              <button
                onClick={handleChangePassword}
                disabled={savingPassword}
                className="w-full py-2.5 bg-accent text-white rounded-xl font-medium hover:bg-accentHover transition-colors disabled:opacity-50"
              >
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </div>

          <div className="mt-6 bg-surface py-2 shadow-sm">
            <div className="px-6 py-4 border-b border-border/60">
              <p className="text-xs text-textSecondary uppercase tracking-wider mb-2">Delete account</p>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Confirm password"
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm outline-none focus:border-danger"
              />
              <button
                onClick={handleDeleteAccount}
                disabled={deletingAccount}
                className="w-full mt-2 py-2 bg-danger text-white rounded-lg text-sm font-semibold disabled:opacity-50"
              >
                {deletingAccount ? "Deleting..." : "Delete account"}
              </button>
            </div>
            <button 
              onClick={handleLogout} 
              className="w-full flex items-center px-6 py-4 hover:bg-surfaceElevated text-danger transition-colors text-left font-medium"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
