import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, LogOut, Save, User as UserIcon } from "lucide-react";
import PageHeader from "../../components/admin/ui/PageHeader";
import FormField, { inputClassName, inputErrorClassName } from "../../components/admin/ui/FormField";
import { useToast } from "../../components/admin/ui/ToastProvider";
import { useAdmin } from "../../components/admin/useAdmin";
import { useAuth } from "../../context/AuthContext";
import { changePassword, updateAdminProfile } from "../../services/adminData";

export default function AdminSettings() {
  const admin = useAdmin();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(admin.fullName);
  const [phone, setPhone] = useState(admin.phone ?? "");
  const [country, setCountry] = useState(admin.country ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [changingPassword, setChangingPassword] = useState(false);

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateAdminProfile({ id: admin.id, fullName: fullName.trim(), phone: phone.trim(), country: country.trim() });
      showToast("Profile updated.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update the profile.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!currentPassword) errors.currentPassword = "Enter your current password.";
    if (newPassword.length < 8) errors.newPassword = "New password must be at least 8 characters.";
    if (newPassword && newPassword === currentPassword) errors.newPassword = "New password must differ from the current password.";
    if (confirmPassword !== newPassword) errors.confirmPassword = "Passwords do not match.";
    setPasswordErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      showToast("Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not change the password.", "error");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Manage your admin profile and account security." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={handleProfileSave} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <UserIcon className="h-4 w-4 text-teal-600" /> Admin profile
          </h3>

          <FormField label="Full name" htmlFor="settings-name" required>
            <input id="settings-name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClassName} />
          </FormField>

          <FormField label="Email" htmlFor="settings-email" hint="Email cannot be changed here.">
            <input id="settings-email" value={admin.email} readOnly className={`${inputClassName} bg-slate-50 text-slate-400`} />
          </FormField>

          <FormField label="Role" htmlFor="settings-role" hint="Role is managed by the system.">
            <input id="settings-role" value="Administrator" readOnly className={`${inputClassName} bg-slate-50 text-slate-400`} />
          </FormField>

          <FormField label="Phone" htmlFor="settings-phone">
            <input
              id="settings-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+977 98XXXXXXXX"
              className={inputClassName}
            />
          </FormField>

          <FormField label="Country" htmlFor="settings-country">
            <input id="settings-country" value={country} onChange={(e) => setCountry(e.target.value)} className={inputClassName} />
          </FormField>

          <button
            type="submit"
            disabled={savingProfile}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-4 w-4" /> {savingProfile ? "Saving..." : "Save profile"}
          </button>
        </form>

        <form onSubmit={handlePasswordSave} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <KeyRound className="h-4 w-4 text-teal-600" /> Change password
          </h3>

          <FormField label="Current password" htmlFor="settings-current-password" required error={passwordErrors.currentPassword}>
            <input
              id="settings-current-password"
              type={showPasswords ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={passwordErrors.currentPassword ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <FormField
            label="New password"
            htmlFor="settings-new-password"
            required
            hint="At least 8 characters."
            error={passwordErrors.newPassword}
          >
            <input
              id="settings-new-password"
              type={showPasswords ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={passwordErrors.newPassword ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <FormField label="Confirm new password" htmlFor="settings-confirm-password" required error={passwordErrors.confirmPassword}>
            <input
              id="settings-confirm-password"
              type={showPasswords ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={passwordErrors.confirmPassword ? inputErrorClassName : inputClassName}
            />
          </FormField>

          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700"
          >
            {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {showPasswords ? "Hide passwords" : "Show passwords"}
          </button>

          <button
            type="submit"
            disabled={changingPassword}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" /> {changingPassword ? "Updating..." : "Change password"}
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <h3 className="text-sm font-bold text-red-800">Log out</h3>
        <p className="mt-1 text-sm text-red-700">Sign out of the GhumGham admin panel on this device.</p>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-4 flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-700"
        >
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>
    </div>
  );
}
